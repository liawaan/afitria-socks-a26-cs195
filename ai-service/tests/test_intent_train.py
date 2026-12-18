from __future__ import annotations

import sys
from pathlib import Path

import pandas as pd
import pytest

AI_SERVICE_DIR = Path(__file__).resolve().parent.parent
if str(AI_SERVICE_DIR) not in sys.path:
    sys.path.insert(0, str(AI_SERVICE_DIR))

from intent_train import build_multilabel_training_data, expected_calibration_error


def test_build_multilabel_training_data_creates_reproducible_pairs():
    texts = pd.Series(["mau beli kaos kaki", "bahannya apa"])
    labels = pd.Series(["beli_eceran", "tanya_product"])

    first_texts, first_labels = build_multilabel_training_data(
        texts, labels, combination_count=5
    )
    second_texts, second_labels = build_multilabel_training_data(
        texts, labels, combination_count=5
    )

    assert first_texts == second_texts
    assert first_labels == second_labels
    assert first_texts[:2] == texts.tolist()
    assert first_labels[:2] == [["beli_eceran"], ["tanya_product"]]
    assert all(labels == ["beli_eceran", "tanya_product"] for labels in first_labels[2:])
    assert all(" dan " in text for text in first_texts[2:])


def test_expected_calibration_error_is_zero_for_perfect_probabilities():
    y_true = pd.DataFrame([[1, 0], [0, 1]]).to_numpy()
    probabilities = pd.DataFrame([[1.0, 0.0], [0.0, 1.0]]).to_numpy()

    assert expected_calibration_error(y_true, probabilities) == 0.0


def test_expected_calibration_error_averages_over_all_label_decisions():
    y_true = pd.DataFrame([[1, 0]]).to_numpy()
    probabilities = pd.DataFrame([[0.8, 0.2]]).to_numpy()

    assert expected_calibration_error(y_true, probabilities) == pytest.approx(0.2)


def test_expected_calibration_error_rejects_mismatched_shapes():
    with pytest.raises(ValueError, match="same shape"):
        expected_calibration_error(
            pd.DataFrame([[1, 0]]).to_numpy(),
            pd.DataFrame([[0.8]]).to_numpy(),
        )
