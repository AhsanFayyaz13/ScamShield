"""The second-opinion classifier: character 3-5-gram TF-IDF + logistic regression."""

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

THRESHOLD = 0.5


def new_pipeline(min_df: int = 3) -> Pipeline:
    # char_wb keeps n-grams inside words, so the site can say which words mattered.
    # min_df drops pieces seen in few messages: smaller file, and nothing rare
    # (such as a leftover name) ends up published inside the model.
    return Pipeline(
        [
            ("tfidf", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), min_df=min_df, max_features=20_000)),
            ("model", LogisticRegression(class_weight="balanced", max_iter=1000)),
        ]
    )


def to_json(pipeline: Pipeline) -> dict:
    """The form web/src/model/textModel.ts reads."""
    vectorizer, model = pipeline["tfidf"], pipeline["model"]
    ngrams = {
        gram: [float(vectorizer.idf_[index]), float(model.coef_[0][index])]
        for gram, index in vectorizer.vocabulary_.items()
    }
    return {"ngrams": ngrams, "intercept": float(model.intercept_[0]), "threshold": THRESHOLD}
