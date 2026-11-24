import os
import json
import random
import joblib
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_predict
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import classification_report, confusion_matrix, f1_score, accuracy_score
from app.preprocess import clean_text
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "data" / "class_intent.csv"
LABELS_PATH = BASE_DIR / "ai-service" / "intent_labels.json"
MODEL_DIR = BASE_DIR / "ai-service" / "models"
MODEL_PATH = os.path.join(MODEL_DIR, "baseline_model.joblib")

def main():
    random.seed(42)
    df = pd.read_csv(DATA_PATH)
    df['clean']= df['pertanyaan'].apply(clean_text)

    X = df['clean'].astype(str)
    y = df['intent']

    X_train, X_test, y_train, y_test = train_test_split(
        X, 
        y, 
        test_size=0.2, 
        random_state=42, 
        stratify=y
    )

    def augment_indonesian_text(text):
        words = text.split()
        augmented_texts = []
        synonyms = {
            "beli": ["pesan", "order", "ambil", "mau", "ingin"],
            "grosir": ["banyak", "partai besar", "jumlah besar", "ratusan", "kodi"],
            "kirim": ["antar", "paket", "ekspedisi", "ongkir"],
            "tanya": ["mau tau", "info", "apakah", "bagaimana"]
        }

        # Ganti kata kunci utama
        new_words = words.copy()
        changed = False
        for i, w in enumerate(new_words):
            for key, val in synonyms.items():
                if w == key:
                    new_words[i] = random.choice(val)
                    changed = True
        if changed:
            augmented_texts.append(" ".join(new_words))

        # Tambahkan variasi partikel khas Indonesia
        phrases = [" permisi", " dong", " ya", " bos", " kak", "min", " gan", " bro", " sis"]
        if len(words) > 2:
            augmented_texts.append(text + random.choice(phrases))

        return augmented_texts

    # Menjalankan proses augmentasi data
    target_intents = ['tanya_product', 'order_grosir', 'shipping_info', 'greeting_chitchat']
    augmented_records = []

    for text, intent in zip(X_train, y_train):
        if intent in target_intents:
            new_texts = augment_indonesian_text(text)
            for t in new_texts:
                augmented_records.append({"clean_text": t, "intent": intent})

    augmented_df = pd.DataFrame(augmented_records)
    X_train_augmented = pd.concat([X_train, augmented_df['clean_text']], ignore_index=True)
    y_train_augmented = pd.concat([y_train, augmented_df['intent']], ignore_index=True)

    print(f"Jumlah data training asli       : {len(X_train)}")
    print(f"Jumlah data training teraugmentasi: {len(X_train_augmented)}")

    base_pipeline = Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True, max_features=3000,)),
        ("classifier", LinearSVC(C=1.0, random_state=42))
    ])

    calibrated_svm = CalibratedClassifierCV(estimator=base_pipeline, method='sigmoid', cv=3)
    calibrated_svm.fit(X_train_augmented.to_numpy(dtype=str), y_train_augmented)

    y_test_pred_svm = calibrated_svm.predict(X_test)
    y_proba_svm = calibrated_svm.predict_proba(X_test)
    max_probas_svm = np.max(y_proba_svm, axis=1)

    print(f"Accuracy      : {accuracy_score(y_test, y_test_pred_svm):.4f}")
    print(f"Macro F1-Score: {f1_score(y_test, y_test_pred_svm, average='macro'):.4f}\n")
    print(classification_report(y_test, y_test_pred_svm))

    labels = sorted(y.unique())
    cm = confusion_matrix(y_test, y_test_pred_svm, labels=labels)

    plt.figure(figsize=(10, 8))
    sns.heatmap(cm, annot=True, fmt="d", cmap="Blues", xticklabels=labels, yticklabels=labels)
    plt.title("Confusion Matrix - Calibrated Linear SVM")
    plt.xlabel("Predicted Label")
    plt.ylabel("True Label")
    plt.xticks(rotation=45, ha="right")
    plt.tight_layout()
    os.makedirs(MODEL_DIR, exist_ok=True)
    plt.savefig(MODEL_DIR / "confusion_matrix.png", dpi=150)
    plt.close()

    with open(LABELS_PATH, "r", encoding="utf-8") as f:
        label_config = json.load(f)
    threshold = float(label_config["confidence_threshold"])
    max_probas = np.max(y_proba_svm, axis=1)
    hasil_df = pd.DataFrame({
        "text": X_test.values,
        "true_label": y_test.values,
        "predicted_intent": y_test_pred_svm,
        "confidence": np.round(max_probas, 2),
        "is_fallback": max_probas < threshold
    })
    print(hasil_df.head(15))

    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(calibrated_svm, MODEL_PATH)
if __name__ == "__main__":
    main()