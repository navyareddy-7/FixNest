import logging

logger = logging.getLogger(__name__)

# Global sentiment model pipeline
sentiment_pipeline = None

def load_model():
    """
    Load the HuggingFace transformers model.
    Call this once on startup.
    """
    global sentiment_pipeline
    try:
        from transformers import pipeline
        logger.info("Loading sentiment analysis model...")
        # Using a widely adopted model for sentiment analysis
        sentiment_pipeline = pipeline("sentiment-analysis", model="cardiffnlp/twitter-roberta-base-sentiment-latest")
        logger.info("Sentiment analysis model loaded successfully.")
    except ImportError:
        logger.error("transformers or torch not installed. Please add them to requirements.")
    except Exception as e:
        logger.error(f"Error loading sentiment model: {e}")

def analyze_sentiment(text: str) -> dict:
    """
    Analyzes sentiment of the text.
    Returns {"label": "Positive" | "Neutral" | "Negative" | "Unknown", "score": float | None}
    """
    if not text or not text.strip():
        return {"label": "Unknown", "score": None}

    if sentiment_pipeline is None:
        logger.warning("Sentiment pipeline not loaded. Returning Unknown.")
        return {"label": "Unknown", "score": None}

    try:
        # truncate text to avoid max length issues with transformers (RoBERTa supports 512 tokens)
        truncated_text = text[:1500] 
        result = sentiment_pipeline(truncated_text)[0]
        
        # Mapping cardiffnlp model outputs to our expected labels
        label_map = {
            "positive": "Positive",
            "neutral": "Neutral",
            "negative": "Negative"
        }
        
        raw_label = result["label"].lower()
        
        return {
            "label": label_map.get(raw_label, "Unknown"),
            "score": float(result["score"])
        }
    except Exception as e:
        logger.error(f"Error during sentiment analysis: {e}")
        return {"label": "Unknown", "score": None}
