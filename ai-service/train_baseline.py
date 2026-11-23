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

    base_pipeline = Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True, max_features=3000,)),
        ("classifier", LinearSVC(C=1.0, random_state=42))
    ])


    calibrated_svm = CalibratedClassifierCV(estimator=base_pipeline, method='sigmoid', cv=3)
    calibrated_svm.fit(X_train, y_train)

    y_test_pred_svm = calibrated_svm.predict(X_test)
    y_proba_svm = calibrated_svm.predict_proba(X_test)
    max_probas_svm = np.max(y_proba_svm, axis=1)

    print(f"Accuracy      : {accuracy_score(y_test, y_test_pred_svm):.4f}")
    print(f"Macro F1-Score: {f1_score(y_test, y_test_pred_svm, average='macro'):.4f}\n")
    print(classification_report(y_test, y_test_pred_svm))

    labels = sorted(y_test.unique())
    cm = confusion_matrix(y_test, y_test_pred_svm, labels=labels)

    plt.figure(figsize=(10, 8))
    sns.heatmap(cm, annot=True, fmt="d", cmap="Blues", xticklabels=labels, yticklabels=labels)
    plt.title("Confusion Matrix - Baseline Logistic Regression")
    plt.xlabel("Predicted Label")
    plt.ylabel("True Label")
    plt.xticks(rotation=45, ha="right")
    plt.tight_layout()
    plt.show()

    threshold = 0.6
    max_probas = np.max(y_proba_svm, axis=1)
    hasil_df = pd.DataFrame({
        "text": X_test.values,
        "true_label": y_test.values,
        "predicted_intent": y_test_pred_svm,
        "confidence": np.round(max_probas, 2),
        "is_fallback": max_probas < threshold
    })
    print(hasil_df.head(15))

    calibrated_svm.fit(X_train, y_train)
    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(calibrated_svm, MODEL_PATH)
if __name__ == "__main__":
    main()