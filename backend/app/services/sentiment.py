import logging
# pyrefly: ignore [missing-import]
from textblob import TextBlob

logger = logging.getLogger(__name__)

def load_model():
    """
    Initialize TextBlob (no heavy model loading required).
    """
    logger.info("Using TextBlob for lightweight sentiment analysis.")

def analyze_sentiment(text: str) -> dict:
    """
    Analyzes sentiment of the text using TextBlob.
    Returns {"label": "Positive" | "Neutral" | "Negative" | "Unknown", "score": float | None}
    """
    if not text or not text.strip():
        return {"label": "Unknown", "score": None}

    try:
        blob = TextBlob(text)
        polarity = blob.sentiment.polarity
        
        # Determine label based on polarity
        # Polarity is between -1.0 and 1.0
        if polarity > 0.1:
            label = "Positive"
        elif polarity < -0.1:
            label = "Negative"
        else:
            label = "Neutral"
            
        # Map polarity (-1.0 to 1.0) to a percentage (0 to 100)
        percentage_score = (polarity + 1) * 50.0
            
        return {
            "label": label,
            "score": round(percentage_score, 2)
        }
    except Exception as e:
        logger.error(f"Error during sentiment analysis: {e}")
        return {"label": "Unknown", "score": None}

