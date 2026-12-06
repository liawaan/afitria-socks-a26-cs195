import os
import json
import random
import joblib
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.pipeline import Pipeline, FeatureUnion
from sklearn.base import TransformerMixin
from sklearn.pipeline import Pipeline, FeatureUnion
from sklearn.base import TransformerMixin
from sklearn.model_selection import train_test_split, GridSearchCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import classification_report, confusion_matrix, f1_score, accuracy_score
from app.preprocess import clean_text
from pathlib import Path
from typing import cast
from typing import cast

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "data" / "class_intent.csv"
LABELS_PATH = BASE_DIR / "ai-service" / "intent_labels.json"
MODEL_DIR = BASE_DIR / "ai-service" / "models"
MODEL_PATH = os.path.join(MODEL_DIR, "intent_model.joblib")

def main():
    # Read data
    random.seed(42)
    df = pd.read_csv(DATA_PATH)
    df['clean']= df['pertanyaan']
    df['clean']= df['pertanyaan']

    X = df['clean'].astype(str)
    y = df['intent']

    # Data splitting
    X_train, X_test, y_train, y_test = train_test_split(
        X, 
        y, 
        test_size=0.3, 
        random_state=42, 
        stratify=y
    )

    # Kata kunci untuk augmentasi teks
    SHORT_QUERY_SEEDS = {
    "tanya_product": [
        "bahan", "bahannya", "bahan apa", "ukuran", "size", "size berapa",
        "panjang", "panjangnya", "ketebalan", "tebal", "elastis", "warna",
        "motif", "polos", "jempol", "muslimah", "anak", "spesifikasi"
    ],
    "stock_check": [
        "ready", "ready?", "stok", "stoknya", "masih ada", "ada stok",
        "ready warna hitam", "stok anak", "kosong gak", "tersedia"
    ],
    "beli_eceran": [
        "harga", "harganya", "berapa", "link shopee", "shopee", "beli",
        "beli satuan", "order 1", "checkout", "mau beli"
    ],
    "order_grosir": [
        "grosir", "harga grosir", "partai", "partai besar", "lusinan",
        "per lusin", "per kodi", "kodi", "reseller", "ambil banyak"
    ],
    "shipping_info": [
        "ongkir", "ongkirnya", "ekspedisi", "kirim", "pengiriman", "jnt", "jne"
    ],
    "payment_info": [
        "cod", "bisa cod", "transfer", "bayar", "pembayaran", "qris", "dp"
    ],
    "greeting_chitchat": [
        "halo", "hai", "hello", "helo", "p", "permisi", "assalamualaikum",
        "selamat pagi", "selamat siang", "selamat sore", "selamat malam",
        "pagi", "siang", "sore", "malam", "om swastiastu", "punapi gatra",
        "halo kak", "halo min", "hai min", "permisi kak", "permisi min",
        "kak", "min", "admin", "halo admin", "test", "tes", "punten", "sampurasun"
    ],
    "closure_chitchat": [
        "terima kasih", "makasih", "makasi", "tq", "thanks", "thank you",
        "ok", "oke", "sip", "siap", "mantap", "bagus", "oke deh", "baik",
        "baik kak", "baik min", "siap min", "siap kak", "makasih infonya",
        "terima kasih banyak", "makasih banyak", "oke siap", "noted", "paham",
        "jelas", "sudah jelas", "aman", "beres", "sip makasih", "ok makasih"
    ]
}

    # Fungsi untuk augmentasi teks
    def augment_indonesian_text(text: str, is_minority: bool = False) -> list[str]:
        words = text.split()
        augmented_texts = []
        synonyms = {
            "beli": ["pesan", "order", "ambil", "mau", "ingin"],
            "grosir": ["banyak", "partai besar", "jumlah besar", "ratusan", "kodi", "lusin", "reseller", "mitra"],
            "grosir": ["banyak", "partai besar", "jumlah besar", "ratusan", "kodi", "lusin", "reseller", "mitra"],
            "kirim": ["antar", "paket", "ekspedisi", "ongkir"],
            "tanya": ["mau tau", "info", "apakah", "bagaimana"],
            "bahan": ["material", "kain", "terbuat dari", "bahannya"],
            "ukuran": ["size", "muat", "panjang", "ukurannya"],
            "ready": ["stok", "tersedia", "masih ada", "ready stok"],
            "batal": ["cancel", "batalin", "gak jadi", "ubah pesanan"],
            "rusak": ["bolong", "cacat", "sobek", "salah kirim", "retur"],
            "halo": ["hai", "hello", "permisi", "selamat pagi", "selamat siang"],
            "makasih": ["terima kasih", "makasi", "thanks", "tq"],
            "oke": ["ok", "sip", "siap", "baik", "noted"]
        }

        new_words = words.copy()
        changed = False
        for i, w in enumerate(new_words):
            for key, val in synonyms.items():
                if w == key:
                    new_words[i] = random.choice(val)
                    changed = True
        if changed:
            augmented_texts.append(" ".join(new_words))

        phrases = [" permisi", " dong", " ya", " bos", " kak", " min", " gan", " bro", " sis", " ?"]
        if len(words) > 2 or is_minority:
            sample_k = 3 if is_minority else 1
            for p in random.sample(phrases, k=sample_k):
                augmented_texts.append(text + p)

        return augmented_texts

    # Fungsi untuk membangun set data pelatihan yang diperluas dengan augmentasi
    def build_augmented_train_set(X_train: pd.Series, y_train: pd.Series) -> tuple[pd.Series, pd.Series]:
        minority_classes = {"greeting_chitchat", "closure_chitchat"}
        
        class_buckets: dict[str, list[str]] = {label: [] for label in y_train.unique()}
        for text, label in zip(X_train, y_train):
            class_buckets[label].append(text)
            is_min = label in minority_classes
            for new_text in augment_indonesian_text(text, is_minority=is_min):
                class_buckets[label].append(new_text)

        short_suffixes = ["", " min", " kak", " ya", "!", "?", " gan", " admin"]
        for label, seeds in SHORT_QUERY_SEEDS.items():
            k_suffix = 4 if label in minority_classes else 2
            for phrase in seeds:
                for suffix in random.sample(short_suffixes, k=k_suffix):
                    class_buckets[label].append(f"{phrase}{suffix}".strip())

        dedup_buckets = {
            label: list(dict.fromkeys(texts)) for label, texts in class_buckets.items()
        }
        target_count = max(len(texts) for texts in dedup_buckets.values())

        aug_texts, aug_labels = [], []
        for label, texts in dedup_buckets.items():
            if len(texts) < target_count:
                # Oversample sisa kekurangan dari variasi unik yang sudah terbentuk
                extra = random.choices(texts, k=target_count - len(texts))
                texts = texts + extra
            aug_texts.extend(texts)
            aug_labels.extend([label] * len(texts))

        return pd.Series(aug_texts), pd.Series(aug_labels)

    X_train_aug, y_train_aug = build_augmented_train_set(X_train, y_train)
    train_df = pd.DataFrame({"text": X_train_aug, "intent": y_train_aug}).drop_duplicates()
    X_train_augmented = train_df["text"].apply(clean_text)
    y_train_augmented = train_df["intent"]

    # Membersihkan data uji
    X_test = X_test.apply(clean_text)

    print(f"Jumlah data training asli       : {len(X_train)}")
    print(f"Jumlah data training teraugmentasi: {len(X_train_aug)}")
    print(f"Jumlah data training teraugmentasi: {len(X_train_aug)}")

    # Membangun vectorizer untuk fitur TF-IDF dengan n-gram kata dan karakter
    vectorizer = FeatureUnion([
        ("word", cast(TransformerMixin, TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True, max_features=3000))),
        ("char", cast(TransformerMixin, TfidfVectorizer(ngram_range=(3, 5), min_df=3, sublinear_tf=True, analyzer='char_wb', max_features=3000)))
    ])

    # Membangun pipeline klasifikasi SVM dengan kalibrasi probabilitas untuk prediksi probabilitas confidence
    pipeline = Pipeline([
        ("tfidf", vectorizer),
        ("classifier", LinearSVC(C=0.5, random_state=42))
    ])
    
    calibrated_svm = CalibratedClassifierCV(estimator=pipeline, method='sigmoid', cv=3)
    calibrated_svm = CalibratedClassifierCV(estimator=pipeline, method='sigmoid', cv=3)
    calibrated_svm.fit(X_train_augmented.to_numpy(dtype=str), y_train_augmented)

    # Mengevaluasi model pada data uji
    y_test_pred_svm = calibrated_svm.predict(X_test)
    y_proba_svm = calibrated_svm.predict_proba(X_test)

    # Menampilkan metrik evaluasi
    print("\n=== EVALUASI MODEL PADA DATA UJI ===")
    print(f"Accuracy      : {accuracy_score(y_test, y_test_pred_svm):.4f}")
    print(f"Macro F1-Score: {f1_score(y_test, y_test_pred_svm, average='macro'):.4f}\n")
    print(classification_report(y_test, y_test_pred_svm))

    # Menampilkan confusion matrix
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

    # Menampilkan hasil prediksi dengan confidence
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

    # Analisis train-test gap untuk mendeteksi overfitting
    train_aug_preds = calibrated_svm.predict(X_train_augmented.to_numpy(dtype=str))
    train_aug_acc = accuracy_score(y_train_augmented, train_aug_preds)
    train_aug_f1 = f1_score(y_train_augmented, train_aug_preds, average="macro")

    X_train_orig_clean = X_train.apply(clean_text)
    train_orig_preds = calibrated_svm.predict(X_train_orig_clean.to_numpy(dtype=str))
    train_orig_acc = accuracy_score(y_train, train_orig_preds)
    train_orig_f1 = f1_score(y_train, train_orig_preds, average="macro")

    test_preds = calibrated_svm.predict(X_test.to_numpy(dtype=str))
    test_acc = accuracy_score(y_test, test_preds)
    test_f1 = f1_score(y_test, test_preds, average="macro")

    acc_gap = train_orig_acc - test_acc
    f1_gap = train_orig_f1 - test_f1

    print("=== ANALISIS TRAIN-TEST GAP ===")
    print(f"Train (Asli) Accuracy : {train_orig_acc:.4f} | Macro F1: {train_orig_f1:.4f}")
    print(f"Train (Aug)  Accuracy : {train_aug_acc:.4f} | Macro F1: {train_aug_f1:.4f}")
    print(f"Test (Murni) Accuracy : {test_acc:.4f} | Macro F1: {test_f1:.4f}")
    print(f"Accuracy Gap          : {acc_gap:.4f} ({acc_gap * 100:.2f}%)")
    print(f"Macro F1 Gap          : {f1_gap:.4f} ({f1_gap * 100:.2f}%)")

    train_aug_preds = calibrated_svm.predict(X_train_augmented.to_numpy(dtype=str))
    train_aug_acc = accuracy_score(y_train_augmented, train_aug_preds)
    train_aug_f1 = f1_score(y_train_augmented, train_aug_preds, average="macro")

    X_train_orig_clean = X_train.apply(clean_text)
    train_orig_preds = calibrated_svm.predict(X_train_orig_clean.to_numpy(dtype=str))
    train_orig_acc = accuracy_score(y_train, train_orig_preds)
    train_orig_f1 = f1_score(y_train, train_orig_preds, average="macro")

    test_preds = calibrated_svm.predict(X_test.to_numpy(dtype=str))
    test_acc = accuracy_score(y_test, test_preds)
    test_f1 = f1_score(y_test, test_preds, average="macro")

    acc_gap = train_orig_acc - test_acc
    f1_gap = train_orig_f1 - test_f1

    print("=== ANALISIS TRAIN-TEST GAP ===")
    print(f"Train (Asli) Accuracy : {train_orig_acc:.4f} | Macro F1: {train_orig_f1:.4f}")
    print(f"Train (Aug)  Accuracy : {train_aug_acc:.4f} | Macro F1: {train_aug_f1:.4f}")
    print(f"Test (Murni) Accuracy : {test_acc:.4f} | Macro F1: {test_f1:.4f}")
    print(f"Accuracy Gap          : {acc_gap:.4f} ({acc_gap * 100:.2f}%)")
    print(f"Macro F1 Gap          : {f1_gap:.4f} ({f1_gap * 100:.2f}%)")

    # Menyimpan model terlatih ke file
    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(calibrated_svm, MODEL_PATH)
    
if __name__ == "__main__":
    main()