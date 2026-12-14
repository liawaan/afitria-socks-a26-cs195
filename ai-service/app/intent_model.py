from __future__ import annotations

import numpy as np
from sklearn.multiclass import OneVsRestClassifier


class MultiLabelIntentModel:
    def __init__(self, estimator: OneVsRestClassifier, classes: np.ndarray) -> None:
        self.estimator = estimator
        self.classes_ = classes

    def predict_proba(self, texts: list[str]) -> np.ndarray:
        return self.estimator.predict_proba(texts)
