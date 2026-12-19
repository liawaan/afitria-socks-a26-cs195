from __future__ import annotations

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.multiclass import OneVsRestClassifier


class MultiLabelIntentModel:
    def __init__(
        self,
        estimator: OneVsRestClassifier,
        classes: np.ndarray,
        calibrators: list[LogisticRegression],
    ) -> None:
        self.estimator = estimator
        self.classes_ = classes
        self.calibrators = calibrators

    def predict_proba(self, texts: list[str]) -> np.ndarray:
        decision_scores = np.asarray(self.estimator.decision_function(texts))
        if decision_scores.ndim == 1:
            decision_scores = decision_scores.reshape(-1, 1)
        return np.column_stack(
            [
                calibrator.predict_proba(decision_scores[:, index].reshape(-1, 1))[:, 1]
                for index, calibrator in enumerate(self.calibrators)
            ]
        )
