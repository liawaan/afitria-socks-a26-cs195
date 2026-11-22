import os
import json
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
from sklearn.metrics import classification_report, confusion_matrix, f1_score, accuracy_score
from app.preprocess import clean_text
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "data" / "class_intent.csv"
LABELS_PATH = BASE_DIR / "ai-service" / "intent_labels.json"
MODEL_DIR = BASE_DIR / "ai-service" / "models"
MODEL_PATH = os.path.join(MODEL_DIR, "baseline_model.joblib")

def main():
    df = pd.read_csv(DATA_PATH)
    df['clean']= df['pertanyaan'].apply(clean_text)

    X = df['clean'].astype(str)
    y = df['intent']

    stop_words_id = [
        "min", "admin", "kak", "ya", "dong", "nih", "sih", "deh",
        "yang", "di", "ke", "dari", "ini", "itu", "untuk", "buat",
        "dan", "atau", "kalau", "kalo", "bisa", "ada"
    ]

    pipeline_lr = Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=(1, 2), stop_words=stop_words_id, sublinear_tf=True, max_features=5000,)),
        ("classifier", LogisticRegression(C=3.0,max_iter=1000, random_state=42))
    ])

    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

    y_pred = cross_val_predict(pipeline_lr, X.to_numpy(), y, cv=skf)
    y_proba = cross_val_predict(pipeline_lr, X.to_numpy(), y, cv=skf, method="predict_proba")

    print(f"Accuracy      : {accuracy_score(y, y_pred):.4f}")
    print(f"Macro F1-Score: {f1_score(y, y_pred, average='macro'):.4f}\n")
    print(classification_report(y, y_pred))

    labels = sorted(y.unique())
    cm = confusion_matrix(y, y_pred, labels=labels)

    plt.figure(figsize=(10, 8))
    sns.heatmap(cm, annot=True, fmt="d", cmap="Blues", xticklabels=labels, yticklabels=labels)
    plt.title("Confusion Matrix - Baseline Logistic Regression")
    plt.xlabel("Predicted Label")
    plt.ylabel("True Label")
    plt.xticks(rotation=45, ha="right")
    plt.tight_layout()
    plt.show()

    max_probas = np.max(y_proba, axis=1)
    hasil_df = pd.DataFrame({
        "text": X.values,
        "true_label": y.values,
        "predicted_intent": y_pred,
        "confidence": np.round(max_probas, 2),
        "is_fallback": max_probas < 0.20
    })
    print(hasil_df.head(15))

    pipeline_lr.fit(X.to_numpy(), y)
    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(pipeline_lr, MODEL_PATH)
if __name__ == "__main__":
    main()