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
from sklearn.model_selection import GroupKFold, train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.multiclass import OneVsRestClassifier
from sklearn.preprocessing import MultiLabelBinarizer
from sklearn.svm import LinearSVC
from sklearn.metrics import classification_report, confusion_matrix, f1_score, accuracy_score
from app.intent_model import MultiLabelIntentModel
from app.preprocess import clean_text
from pathlib import Path
from typing import TypedDict, cast

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "data" / "class_intent.csv"
LABELS_PATH = BASE_DIR / "ai-service" / "intent_labels.json"
MODEL_DIR = BASE_DIR / "ai-service" / "models"
MODEL_PATH = os.path.join(MODEL_DIR, "intent_model.joblib")


class MultiLabelRecord(TypedDict):
    text: str
    labels: list[str]


def build_multilabel_training_data(
    texts: pd.Series,
    labels: pd.Series,
    combination_count: int = 2000,
    random_state: int = 42,
) -> tuple[list[str], list[list[str]]]:
    records: list[MultiLabelRecord] = [
        {"text": str(text), "labels": [str(label)]}
        for text, label in zip(texts, labels)
    ]
    augmented_records = list(records)
    rng = random.Random(random_state)

    for _ in range(combination_count):
        item1 = rng.choice(records)
        item2 = rng.choice(records)
        if item1["labels"][0] != item2["labels"][0]:
            combined_labels = sorted(set(item1["labels"] + item2["labels"]))
            augmented_records.append(
                {
                    "text": f"{item1['text']} dan {item2['text']}",
                    "labels": combined_labels,
                }
            )

    return (
        [record["text"] for record in augmented_records],
        [record["labels"] for record in augmented_records],
    )


def expected_calibration_error(
    y_true: np.ndarray,
    y_probability: np.ndarray,
    n_bins: int = 10,
) -> float:
    if y_true.shape != y_probability.shape:
        raise ValueError("y_true and y_probability must have the same shape")
    if n_bins < 1:
        raise ValueError("n_bins must be at least 1")

    targets = np.asarray(y_true, dtype=float).ravel()
    probabilities = np.asarray(y_probability, dtype=float).ravel()
    edges = np.linspace(0.0, 1.0, n_bins + 1)
    ece = 0.0
    for bin_index in range(n_bins):
        lower, upper = edges[bin_index], edges[bin_index + 1]
        if bin_index == 0:
            in_bin = (probabilities >= lower) & (probabilities <= upper)
        else:
            in_bin = (probabilities > lower) & (probabilities <= upper)
        if in_bin.any():
            ece += in_bin.mean() * abs(
                targets[in_bin].mean() - probabilities[in_bin].mean()
            )
    return float(ece)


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

    mlb = MultiLabelBinarizer(classes=sorted(y_train.unique()))
    mlb.fit([[str(label)] for label in y_train.unique()])

    def prepare_training_data(
        source_texts: pd.Series,
        source_labels: pd.Series,
    ) -> tuple[np.ndarray, np.ndarray]:
        augmented_texts, augmented_labels = build_augmented_train_set(
            source_texts, source_labels
        )
        single_label_df = pd.DataFrame(
            {"text": augmented_texts, "intent": augmented_labels}
        ).drop_duplicates()
        pair_texts, pair_labels = build_multilabel_training_data(
            source_texts, source_labels
        )
        texts = single_label_df["text"].apply(clean_text).tolist()
        label_sets = [[str(label)] for label in single_label_df["intent"]]
        texts.extend(clean_text(text) for text in pair_texts[len(source_texts):])
        label_sets.extend(pair_labels[len(source_texts):])
        return np.asarray(texts, dtype=str), mlb.transform(label_sets)

    X_train_augmented, y_train_augmented = prepare_training_data(X_train, y_train)

    # Membersihkan data uji
    X_test = X_test.apply(clean_text)
    with open(LABELS_PATH, "r", encoding="utf-8") as f:
        label_config = json.load(f)
    threshold = float(label_config["confidence_threshold"])

    print(f"Jumlah data training asli       : {len(X_train)}")
    print(f"Jumlah data training teraugmentasi: {len(X_train_augmented)}")

    def make_classifier() -> OneVsRestClassifier:
        vectorizer = FeatureUnion([
            ("word", cast(TransformerMixin, TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True, max_features=3000))),
            ("char", cast(TransformerMixin, TfidfVectorizer(ngram_range=(3, 5), min_df=3, sublinear_tf=True, analyzer='char_wb', max_features=3000)))
        ])
        pipeline = Pipeline([
            ("tfidf", vectorizer),
            ("classifier", LinearSVC(C=0.5, random_state=42))
        ])
        return OneVsRestClassifier(pipeline)

    # Calibrate on out-of-fold predictions from original examples; generated
    # variants are built only from each fold's training partition.
    groups = X_train.apply(lambda text: clean_text(str(text)))
    n_splits = min(5, int(groups.nunique()))
    if n_splits < 2:
        raise ValueError("GroupKFold calibration requires at least two unique text groups")

    group_kfold = GroupKFold(n_splits=n_splits)
    oof_scores = np.full((len(X_train), len(mlb.classes_)), np.nan)
    clean_train_texts = X_train.apply(clean_text).to_numpy(dtype=str)
    for fold_index, (fit_indices, validation_indices) in enumerate(
        group_kfold.split(X_train, y_train, groups=groups),
        start=1,
    ):
        fold_texts, fold_labels = prepare_training_data(
            X_train.iloc[fit_indices], y_train.iloc[fit_indices]
        )
        fold_classifier = make_classifier()
        fold_classifier.fit(fold_texts, fold_labels)
        fold_scores = np.asarray(
            fold_classifier.decision_function(clean_train_texts[validation_indices])
        )
        if fold_scores.ndim == 1:
            fold_scores = fold_scores.reshape(-1, 1)
        oof_scores[validation_indices] = fold_scores
        print(
            f"GroupKFold calibration fold {fold_index}/{n_splits}: "
            f"train={len(fit_indices)}, validation={len(validation_indices)}"
        )

    if np.isnan(oof_scores).any():
        raise RuntimeError("GroupKFold did not produce out-of-fold scores for every row")

    calibrators = [
        LogisticRegression(max_iter=1000).fit(
            oof_scores[:, class_index].reshape(-1, 1),
            (y_train.to_numpy() == label).astype(int),
        )
        for class_index, label in enumerate(mlb.classes_)
    ]

    final_classifier = make_classifier()
    final_classifier.fit(X_train_augmented, y_train_augmented)
    multilabel_model = MultiLabelIntentModel(
        final_classifier, mlb.classes_, calibrators
    )

    def predict_primary(texts: pd.Series | np.ndarray) -> np.ndarray:
        probabilities = multilabel_model.predict_proba(np.asarray(texts, dtype=str))
        return mlb.classes_[probabilities.argmax(axis=1)]

    def predict_multilabel(texts: pd.Series | np.ndarray) -> np.ndarray:
        probabilities = multilabel_model.predict_proba(np.asarray(texts, dtype=str))
        predictions = probabilities >= threshold
        empty_rows = ~predictions.any(axis=1)
        predictions[empty_rows, probabilities[empty_rows].argmax(axis=1)] = True
        return predictions

    # Mengevaluasi model pada data uji
    y_proba_svm = multilabel_model.predict_proba(X_test.to_numpy(dtype=str))
    y_test_multilabel = mlb.transform([[str(label)] for label in y_test])
    y_test_pred_svm = mlb.classes_[y_proba_svm.argmax(axis=1)]

    # Menampilkan metrik evaluasi
    print("\n=== EVALUASI MODEL PADA DATA UJI ===")
    print(f"Accuracy      : {accuracy_score(y_test, y_test_pred_svm):.4f}")
    print(f"Macro F1-Score: {f1_score(y_test, y_test_pred_svm, average='macro'):.4f}\n")
    print(
        f"Expected Calibration Error (10-bin, multilabel): "
        f"{expected_calibration_error(y_test_multilabel, y_proba_svm):.4f}"
    )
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
    train_aug_preds = predict_multilabel(X_train_augmented)
    train_aug_acc = accuracy_score(y_train_augmented, train_aug_preds)
    train_aug_f1 = f1_score(y_train_augmented, train_aug_preds, average="micro")

    X_train_orig_clean = X_train.apply(clean_text)
    train_orig_preds = predict_primary(X_train_orig_clean)
    train_orig_acc = accuracy_score(y_train, train_orig_preds)
    train_orig_f1 = f1_score(y_train, train_orig_preds, average="macro")

    test_preds = predict_primary(X_test)
    test_acc = accuracy_score(y_test, test_preds)
    test_f1 = f1_score(y_test, test_preds, average="macro")

    acc_gap = train_orig_acc - test_acc
    f1_gap = train_orig_f1 - test_f1

    print("=== ANALISIS TRAIN-TEST GAP ===")
    print(f"Train (Asli) Accuracy : {train_orig_acc:.4f} | Macro F1: {train_orig_f1:.4f}")
    print(f"Train (Aug) Exact Match: {train_aug_acc:.4f} | Micro F1: {train_aug_f1:.4f}")
    print(f"Test (Murni) Accuracy : {test_acc:.4f} | Macro F1: {test_f1:.4f}")
    print(f"Accuracy Gap          : {acc_gap:.4f} ({acc_gap * 100:.2f}%)")
    print(f"Macro F1 Gap          : {f1_gap:.4f} ({f1_gap * 100:.2f}%)")

    query_uji_akhir = [
    # === 5 SINGLE INTENT ===
    "apakah ada stok untuk kaos kaki warna putih polos?", # stock_check
    "tolong batalkan saja pesanan saya yang nomor 54321", # cancel_order
    "bagaimana cara saya melakukan pembayaran via transfer bank?", # payment_info
    "berapa lama waktu pengiriman paket ke area Surabaya?", # shipping_info
    "saya mau beli eceran kaos kaki jempol dua pasang", # beli_eceran

    # === 10 MULTI-LABEL INTENT (TANPA TYPO) ===
    "halo selamat pagi, apakah produk kaos kaki olahraga ini masih ready?", # greeting_chitchat & stock_check
    "apakah bisa kirim pakai gosend hari ini dan sekalian saya mau tanya ongkir ke Jakarta Barat", # shipping_info (double confirmation)
    "bisa beli grosir untuk reseller? dapat potongan harga berapa ya admin?", # order_grosir & tanya_product
    "saya mau komplain barang yang dikirim rusak, mohon info cara retur dan pengembalian dana", # complain_return
    "halo admin, tolong batalkan pesanan saya karena salah memilih metode pembayaran", # greeting_chitchat, cancel_order & payment_info
    "apakah ada kaos kaki ukuran anak-anak dan bisa bayar di tempat atau COD?", # tanya_product & payment_info
    "saya ingin memesan grosir dalam jumlah banyak sekaligus menanyakan status pengiriman resi saya", # order_grosir & shipping_info
    "halo kak, terima kasih banyak atas bantuannya, sangat ramah sekali responnya!", # greeting_chitchat
    "apakah bumi itu memiliki atmosfer pelindung yang tebal?", # out_of_scope
    "saya mau membatalkan pesanan ini dan mengajukan komplain karena barang tidak kunjung sampai", # cancel_order, complain_return & shipping_info

    # === 5 MULTI-LABEL INTENT (DENGAN TYPO) ===
    "halo min, brgny ready gk? sy bwt pesenny kirimnya pake gosend besok ya", # greeting_chitchat, stock_check & shipping_info
    "batalin pesanan sy min, sekalian gmn cara refund balikin uang sy tdg tf lewat gopay", # cancel_order, complain_return & payment_info
    "permisi kak mau tny hargany dapet diskon klu ambil grosiran bwt reseller banyak", # greeting_chitchat, order_grosir & tanya_product
    "nyampe jkt kirimnya pake jne brp hari ya? bs bayar cod tdk ya admin", # shipping_info & payment_info
    "balikin uang sy, brgny robek parah ini sy mau retur komplain fast respon ya" # complain_return
    ]

    print("=== PENGUJIAN AKHIR MODEL MULTI-LABEL SVM TERBAIK ===\n")
    for q in query_uji_akhir:
        predicted = predict_multilabel(pd.Series([clean_text(q)]))[0]
        print(f"{q} -> {mlb.classes_[predicted].tolist()}")

    # Menyimpan model terlatih ke file
    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(multilabel_model, MODEL_PATH)
    
if __name__ == "__main__":
    main()
