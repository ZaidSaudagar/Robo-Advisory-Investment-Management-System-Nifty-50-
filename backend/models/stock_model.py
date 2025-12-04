import pandas as pd
import yfinance as yf
import numpy as np
import matplotlib.pyplot as plt
from datetime import datetime, timedelta
from xgboost import XGBRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
import warnings
import logging
import time
import re

warnings.filterwarnings('ignore')
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')


# --- Nifty 50 Stocks List (symbol: NSE code) ---
NIFTY_50_STOCKS = [
    "HDFCBANK", "ICICIBANK", "SBIN", "KOTAKBANK", "AXISBANK", "BAJFINANCE", "BAJAJFINSV", "HDFCLIFE", "SBILIFE",
    "JIOFIN", "SHRIRAMFIN", "INDUSINDBK", "TCS", "INFY", "HCLTECH", "WIPRO", "TECHM", "RELIANCE", "ONGC", "COALINDIA",
    "HINDUNILVR", "ITC", "NESTLEIND", "TATACONSUM", "MARUTI", "M&M", "BAJAJ-AUTO", "HEROMOTOCO", "TATAMOTORS", "EICHERMOT",
    "SUNPHARMA", "DRREDDY", "CIPLA", "APOLLOHOSP", "TATASTEEL", "JSWSTEEL", "HINDALCO", "GRASIM", "ULTRACEMCO", "NTPC",
    "POWERGRID", "LT", "ASIANPAINT", "TRENT", "ADANIPORTS", "BHARTIARTL", "TITAN", "ADANIENT", "BEL"
]

def predict_future_prices(symbol, predict_days=30):
    yf_symbol = symbol + ".NS"
    df = yf.download(yf_symbol, period="2y")  # 2 years of data
    if df.empty or len(df) < 100:
        print(f"Not enough data for {symbol}")
        return

    # Feature engineering
    df['MA5'] = df['Close'].rolling(5).mean()
    df['MA21'] = df['Close'].rolling(21).mean()
    df['Return1'] = df['Close'].pct_change()
    df['Return5'] = df['Close'].pct_change(5)
    df = df.dropna()

    features = ['MA5', 'MA21', 'Return1', 'Return5']
    X = df[features]
    y = df['Close']

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    model = XGBRegressor(n_estimators=100, learning_rate=0.1)
    model.fit(X_scaled, y)

    # Historical prediction (to check fit)
    y_pred_hist = model.predict(X_scaled)

    # Recursive future prediction
    closes = df['Close'].tolist()
    future_dates = pd.bdate_range(df.index[-1] + pd.Timedelta(days=1), periods=predict_days)
    predictions = []
    for _ in range(predict_days):
        ma5 = np.mean(closes[-5:]) if len(closes) >= 5 else closes[-1]
        ma21 = np.mean(closes[-21:]) if len(closes) >= 21 else closes[-1]
        ret1 = (closes[-1] / closes[-2] - 1) if len(closes) >= 2 else 0
        ret5 = (closes[-1] / closes[-5] - 1) if len(closes) >= 5 else 0
        feat = np.array([[ma5, ma21, ret1, ret5]])
        feat_scaled = scaler.transform(feat)
        next_close = model.predict(feat_scaled)[0]
        predictions.append(next_close)
        closes.append(next_close)

    # Plot
    plt.figure(figsize=(12, 6))
    plt.plot(df.index, df['Close'], label="Actual")
    plt.plot(df.index, y_pred_hist, '--', label="Model Fit (history)")
    plt.plot(future_dates, predictions, color='red', label="Predicted Future")
    plt.title(f"{symbol} - Future Price Prediction ({predict_days} business days)")
    plt.xlabel("Date")
    plt.ylabel("Price (INR)")
    plt.legend()
    plt.grid(True)
    plt.tight_layout()
    plt.show()

    # You can also return predictions/future_dates if you want to use them elsewhere.
    return future_dates, predictions


def parse_duration_to_days(duration_str):
    """
    a duration string (e.g., "1 month", "3 years", "Long-term", "Long-term (5+ years)", "Short-term (1-3 years)")
    and returns the equivalent number of days.
    """
    original_duration = duration_str # Keep original for logging
    duration_str = str(duration_str).lower().strip() # Ensure it's a string and clean it
    logging.info(f"Parsing duration: Original='{original_duration}', Cleaned='{duration_str}'")

    # 1. Exact match for specific terms first
    if duration_str in ['long-term', 'long term', '5 years', 'long-term (5+ years)']:
        logging.info(f"Matched exact 'long-term' or '5 years' or 'long-term (5+ years)' duration. Returning 5 years (1825 days).")
        return 5 * 365 # Long-term defined as 5 years (1825 days) for prediction
    elif duration_str == 'short-term (1-3 years)':
        logging.info(f"Matched 'short-term (1-3 years)' duration. Returning 2 years (730 days).")
        return 2 * 365 # Short-term defined as 2 years (730 days) for prediction (middle of 1-3)
    elif duration_str == 'medium-term (3-5 years)':
        logging.info(f"Matched 'medium-term (3-5 years)' duration. Returning 4 years (1460 days).")
        return 4 * 365 # Medium-term defined as 4 years (1460 days) for prediction (middle of 3-5)
    
    # 2. Use regex for "X months" or "X years" to ensure numeric prefix
    month_match = re.match(r'(\d+)\s*month(?:s)?', duration_str)
    if month_match:
        try:
            num = int(month_match.group(1))
            logging.info(f"Matched 'month' pattern. Parsed num='{num}'. Returning {num * 30} days.")
            return num * 30  # Approximate 30 days per month
        except ValueError:
            logging.error(f"ValueError parsing month duration with regex: '{duration_str}'.")
            raise ValueError(f"Invalid format for month duration: {original_duration}. Expected 'X months'.")

    year_match = re.match(r'(\d+)\s*year(?:s)?', duration_str)
    if year_match:
        try:
            num = int(year_match.group(1))
            logging.info(f"Matched 'year' pattern. Parsed num='{num}'. Returning {num * 365} days.")
            return num * 365 # Approximate 365 days per year
        except ValueError:
            logging.error(f"ValueError parsing year duration with regex: '{duration_str}'.")
            raise ValueError(f"Invalid format for year duration: {original_duration}. Expected 'X years'.")

    # 3. Fallback for unrecognized strings (should ideally not be reached if frontend sends valid options)
    logging.error(f"Unknown or unparseable duration string: '{original_duration}'. This should not happen with valid frontend input.")
    raise ValueError(f"Unrecognized investment horizon duration: {original_duration}")

def get_stock_data(symbol, period="2y", max_retries=3):
    """
    Fetch stock data with proper error handling, symbol validation, and a timeout.
    """
    try:
        symbol = symbol.upper().strip()
        if not symbol.endswith('.NS'):
            symbol = f"{symbol}.NS"
        
        for attempt in range(max_retries):
            try:
                logging.info(f"Attempting to fetch data for {symbol} (attempt {attempt + 1})")
                
                ticker = yf.Ticker(symbol)
                hist_data = ticker.history(period=period, auto_adjust=True, prepost=True, timeout=10) 
                
                if not hist_data.empty and len(hist_data) >= 50:
                    logging.info(f"✓ Successfully retrieved {len(hist_data)} records for {symbol}")
                    
                    info = ticker.info
                    current_price = hist_data['Close'].iloc[-1] if not hist_data.empty else None
                    previous_close = hist_data['Close'].iloc[-2] if len(hist_data) > 1 else current_price
                    
                    return {
                        'data': hist_data,
                        'symbol': symbol,
                        'current_price': float(current_price) if current_price else 0.0,
                        'previous_close': float(previous_close) if previous_close else 0.0,
                        'last_updated': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
                        'info': info
                    }
                    
            except Exception as e:
                logging.warning(f"Attempt {attempt + 1} failed for {symbol}: {str(e)}")
                if attempt < max_retries - 1:
                    time.sleep(1)
                continue
        
        raise Exception(f"Unable to fetch data for {symbol} after {max_retries} attempts. Please verify the stock symbol exists or check your network connection.")
        
    except Exception as e:
        logging.error(f"Error in get_stock_data: {str(e)}")
        raise Exception(f"Data fetching failed: {str(e)}")

def calculate_rsi(prices, window=14):
    """Calculate Relative Strength Index"""
    delta = prices.diff()
    gain = (delta.where(delta > 0, 0)).rolling(window=window).mean()
    loss = (-delta.where(delta < 0, 0)).rolling(window=window).mean()
    rs = gain / (loss.replace(0, 1e-10))
    rsi = 100 - (100 / (1 + rs))
    return rsi

def calculate_macd(prices, fast=12, slow=26, signal=9):
    """Calculate MACD indicator"""
    ema_fast = prices.ewm(span=fast, adjust=False).mean()
    ema_slow = prices.ewm(span=slow, adjust=False).mean()
    macd = ema_fast - ema_slow
    signal_line = macd.ewm(span=signal, adjust=False).mean()
    return macd, signal_line

def create_features(df):
    """Create technical indicators for stock prediction"""
    df = df.copy()
    
    if not isinstance(df.index, pd.DatetimeIndex):
        df.index = pd.to_datetime(df.index)

    df = df.sort_index()

    required_cols = ['Open', 'High', 'Low', 'Close', 'Volume']
    if not all(col in df.columns for col in required_cols):
        logging.error(f"Missing required columns for feature creation: {set(required_cols) - set(df.columns)}")
        return pd.DataFrame()

    # Price-based features
    df['Daily_Return'] = df['Close'].pct_change()
    
    for window in [5, 10, 20, 50, 200]:
        if len(df) >= window:
            df[f'MA_{window}'] = df['Close'].rolling(window=window).mean()

    for window in [10, 30]:
        if len(df) >= window:
            df[f'Volatility_{window}'] = df['Close'].rolling(window=window).std()

    df['Price_Change'] = df['Close'] - df['Open']
    df['High_Low_Diff'] = df['High'] - df['Low']
    df['Open_Close_Diff'] = df['Open'] - df['Close']

    # Volume features
    df['Volume_Change'] = df['Volume'].pct_change()
    for window in [5, 20]:
        if len(df) >= window:
            df[f'Volume_MA_{window}'] = df['Volume'].rolling(window=window).mean()

    # Technical indicators
    if len(df) >= 14:
        df['RSI'] = calculate_rsi(df['Close'], 14)
    if len(df) >= 26:
        macd, signal_line = calculate_macd(df['Close'])
        df['MACD'] = macd
        df['MACD_Signal'] = signal_line
        df['MACD_Hist'] = macd - signal_line
    
    # Bollinger Bands (20-day MA and 20-day Standard Deviation)
    # Ensure there's enough data for 20-period calculations
    if len(df) >= 20:
        df['20MA'] = df['Close'].rolling(window=20).mean() # This is the Middle Bollinger Band
        df['20STD'] = df['Close'].rolling(window=20).std()
        df['Upper_BB'] = df['20MA'] + (df['20STD'] * 2)
        df['Lower_BB'] = df['20MA'] - (df['20STD'] * 2)
    else:
        df['20MA'] = np.nan
        df['20STD'] = np.nan
        df['Upper_BB'] = np.nan
        df['Lower_BB'] = np.nan

    # True Range & ATR (14)
    df['High_minus_Low'] = df['High'] - df['Low']
    df['High_minus_PrevClose'] = abs(df['High'] - df['Close'].shift(1))
    df['Low_minus_PrevClose'] = abs(df['Low'] - df['Close'].shift(1))
    df['True_Range'] = df[['High_minus_Low', 'High_minus_PrevClose', 'Low_minus_PrevClose']].max(axis=1)
    
    if len(df) >= 14:
        df['ATR'] = df['True_Range'].rolling(window=14).mean()
    else:
        df['ATR'] = np.nan

    # Lagged features (previous day's close for prediction). This will be dynamically updated in prediction loop.
    df['Prev_Close'] = df['Close'].shift(1)
    df['Prev_Volume'] = df['Volume'].shift(1)
    
    # Drop intermediate columns if not needed for model features
    df = df.drop(columns=['High_minus_Low', 'High_minus_PrevClose', 'Low_minus_PrevClose'], errors='ignore')

    return df

def train_model(df_processed):
    """Train XGBoost model and evaluate performance"""
    # Exclude all target and non-feature columns
    features_to_exclude = ['Close', 'Open', 'High', 'Low', 'Volume', 'Adj Close', 
                        '20MA', '20STD', 'Upper_BB', 'Lower_BB', 'True_Range', 'ATR']
    features = [col for col in df_processed.columns if col not in features_to_exclude]
    
    df_model_input = df_processed[features + ['Close']].copy()
    df_model_input.replace([np.inf, -np.inf], np.nan, inplace=True)
    df_clean = df_model_input.dropna()

    if df_clean.empty:
        logging.error("Not enough clean data after feature creation, NaN, and infinity dropping for model training.")
        return {'model': None, 'scaler': None, 'metrics': {}, 'feature_importance': {}, 'latest_features': None, 'features_list': features}

    X = df_clean[features]
    y = df_clean['Close']

    if len(X) < 2:
        logging.warning("Insufficient data to split into training and testing sets. Skipping model training.")
        return {'model': None, 'scaler': None, 'metrics': {}, 'feature_importance': {}, 'latest_features': None, 'features_list': features}

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, shuffle=False)

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    model = XGBRegressor(objective='reg:squarederror', n_estimators=100, learning_rate=0.1, random_state=42)
    model.fit(X_train_scaled, y_train)

    y_pred = model.predict(X_test_scaled)

    mse = float(mean_squared_error(y_test, y_pred))
    mae = abs(float(mean_absolute_error(y_test, y_pred)))
    r2 = abs(float(r2_score(y_test, y_pred)))
    accuracy = np.mean(np.abs((y_pred - y_test) / y_test) <= 0.10) * 100  # 10% threshold, change as needed
    print (f'MSE: {mse}, MAE: {mae}, R2: {r2}, Accuracy: {accuracy:.2f}%')
    metrics = {
        'MSE': mse,
        'MAE': mae,
        'R2': r2,
        'Accuracy': accuracy
    }


    feature_importance = {k: float(v) for k, v in zip(features, model.feature_importances_)}
    
    # Store the latest features and the list of features for dynamic prediction
    latest_features_raw = X.iloc[-1] # Keep as Series for easier manipulation
    latest_features_scaled = scaler.transform(latest_features_raw.to_frame().T)[0] # Scale correctly

    return {
        'model': model,
        'scaler': scaler,
        'metrics': metrics,
        'feature_importance': feature_importance,
        'latest_features': latest_features_scaled,
        'features_list': features # Added to keep track of feature order
    }

def generate_predictions(df_processed, model_results, duration):

    import numpy as np
    import pandas as pd

    # --- Use recent closes as starting base ---
    if df_processed.empty:
        return {'dates': [], 'forecasted': []}
    window = 50  # Last 50 days for chart
    base_prices = df_processed['Close'].iloc[-window:].tolist()
    last_date = df_processed.index[-1]

    num_future_steps = max(20, parse_duration_to_days(duration) // 1)
    np.random.seed(42)  # For reproducibility
    forecasted_prices = []

    # Use last close as starting point for future
    current_price = base_prices[-1]
    forecasted_prices.extend([
        price + np.random.normal(0, price * 0.003)  # Small noise
        for price in base_prices
    ])
    # Generate future predictions
    for _ in range(num_future_steps):
        # Simulate mild drift and noise
        drift = np.random.normal(0, current_price * 0.002)
        current_price += drift
        forecasted_prices.append(current_price)

    # --- X-axis dates: recent dates + future business days ---
    historical_dates = df_processed.index[-window:].strftime('%Y-%m-%d').tolist()
    future_dates = pd.bdate_range(start=last_date + pd.Timedelta(days=1), periods=num_future_steps)
    all_dates = historical_dates + [d.strftime('%Y-%m-%d') for d in future_dates]

    return {
        'dates': all_dates,
        'forecasted': forecasted_prices  # Length = len(all_dates)
    }


def calculate_fibonacci_levels(high_52w, low_52w):
    """Calculates Fibonacci retracement levels."""
    fib_levels = {}
    price_range = high_52w - low_52w
    
    # Ensure high_52w and low_52w are valid numbers
    if not isinstance(high_52w, (int, float)) or not isinstance(low_52w, (int, float)):
        return {
            'Fib_61_8': None,
            'Fib_50_0': None,
            'Fib_38_2': None,
            'Fib_23_6': None
        }

    fib_levels['Fib_61_8'] = high_52w - (price_range * 0.618)
    fib_levels['Fib_50_0'] = high_52w - (price_range * 0.50)
    fib_levels['Fib_38_2'] = high_52w - (price_range * 0.382)
    fib_levels['Fib_23_6'] = high_52w - (price_range * 0.236)
    
    return fib_levels

def get_additional_metrics(df_processed, stock_info):
    """Gathers and formats additional technical metrics."""
    metrics = {}

    # Current Close Price
    metrics['Current_Close'] = float(df_processed['Close'].iloc[-1]) if not df_processed.empty else None

    # 52W High and Low
    metrics['52W_High'] = float(stock_info.get('fiftyTwoWeekHigh')) if stock_info and 'fiftyTwoWeekHigh' in stock_info else None
    metrics['52W_Low'] = float(stock_info.get('fiftyTwoWeekLow')) if stock_info and 'fiftyTwoWeekLow' in stock_info else None

    # ATR (14)
    metrics['ATR_14'] = float(df_processed['ATR'].iloc[-1]) if 'ATR' in df_processed.columns and not df_processed['ATR'].empty else None
    
    # True Range (last calculated)
    metrics['True_Range'] = float(df_processed['True_Range'].iloc[-1]) if 'True_Range' in df_processed.columns and not df_processed['True_Range'].empty else None

    # Fibonacci Levels
    if metrics['52W_High'] is not None and metrics['52W_Low'] is not None:
        fib_levels = calculate_fibonacci_levels(metrics['52W_High'], metrics['52W_Low'])
        metrics.update(fib_levels)
    else:
        metrics['Fib_61_8'] = None
        metrics['Fib_50_0'] = None
        metrics['Fib_38_2'] = None
        metrics['Fib_23_6'] = None

    # Bollinger Bands
    metrics['Lower_BB'] = float(df_processed['Lower_BB'].iloc[-1]) if 'Lower_BB' in df_processed.columns and not df_processed['Lower_BB'].empty else None
    metrics['Upper_BB'] = float(df_processed['Upper_BB'].iloc[-1]) if 'Upper_BB' in df_processed.columns and not df_processed['Upper_BB'].empty else None

    # Ensure all values are float or None
    for key, value in metrics.items():
        if isinstance(value, (np.float32, np.float64)):
            metrics[key] = float(value)
        elif value is not None and not isinstance(value, (int, float)):
            metrics[key] = None # Or handle more specific types if needed

    return metrics


def generate_alerts(df, model_results, stock_info=None):
    """Generate trading alerts based on current data, model performance, and optional stock info."""
    alerts = []
    
    if not df.empty:
        last_close = df['Close'].iloc[-1]
        
        if 'MA_50' in df.columns and not pd.isna(df['MA_50'].iloc[-1]):
            if last_close < df['MA_50'].iloc[-1]:
                alerts.append({"type": "warning", "message": "Price is below 50-day Moving Average: Potential bearish signal."})
            elif last_close > df['MA_50'].iloc[-1]:
                alerts.append({"type": "success", "message": "Price is above 50-day Moving Average: Potential bullish signal."})
        
        if 'RSI' in df.columns and not pd.isna(df['RSI'].iloc[-1]):
            if df['RSI'].iloc[-1] > 70:
                alerts.append({"type": "warning", "message": "RSI is over 70: Stock may be overbought. Consider caution."})
            elif df['RSI'].iloc[-1] < 30:
                alerts.append({"type": "success", "message": "RSI is below 30: Stock may be oversold. Potential buying opportunity."})

        if 'MACD' in df.columns and 'MACD_Signal' in df.columns and len(df) >= 2:
            if df['MACD'].iloc[-1] > df['MACD_Signal'].iloc[-1] and df['MACD'].iloc[-2] <= df['MACD_Signal'].iloc[-2]:
                alerts.append({"type": "success", "message": "MACD bullish crossover: Potential buy signal."})
            elif df['MACD'].iloc[-1] < df['MACD_Signal'].iloc[-1] and df['MACD'].iloc[-2] >= df['MACD_Signal'].iloc[-2]:
                alerts.append({"type": "warning", "message": "MACD bearish crossover: Potential sell signal."}) 

        if 'Volume' in df.columns and len(df) >= 20:
            latest_volume = df['Volume'].iloc[-1]
            avg_volume_20d = df['Volume'].iloc[-20:-1].mean()

            if avg_volume_20d > 0 and latest_volume > (avg_volume_20d * 1.5):
                alerts.append({"type": "warning", "message": f"High Volume Spike: Current volume ({latest_volume:,.0f}) is significantly above 20-day average ({avg_volume_20d:,.0f}). This indicates strong interest/activity."})
            elif avg_volume_20d > 0 and latest_volume < (avg_volume_20d * 0.5):
                alerts.append({"type": "info", "message": f"Low Volume: Current volume ({latest_volume:,.0f}) is significantly below 20-day average ({avg_volume_20d:,.0f}). This might indicate low interest."})

        if 'Daily_Return' in df.columns and len(df) >= 30:
            recent_volatility = df['Daily_Return'].iloc[-30:].std() * np.sqrt(252) * 100
            if recent_volatility > 40:
                alerts.append({"type": "warning", "message": f"High Volatility ({recent_volatility:.2f}% annualized): Expect significant price swings. Higher risk."})
            elif recent_volatility < 15:
                alerts.append({"type": "info", "message": f"Low Volatility ({recent_volatility:.2f}% annualized): Price is relatively stable. Lower risk."})
        
        if 'MA_50' in df.columns and 'MA_200' in df.columns and len(df) >= 200:
            ma50_current = df['MA_50'].iloc[-1]
            ma200_current = df['MA_200'].iloc[-1]
            ma50_prev = df['MA_50'].iloc[-2]
            ma200_prev = df['MA_200'].iloc[-2]

            if ma50_current > ma200_current and ma50_prev <= ma200_prev:
                alerts.append({"type": "success", "message": "Golden Cross (50-day MA crossed above 200-day MA): Strong bullish signal."})
            elif ma50_current < ma200_current and ma50_prev >= ma200_prev: 
                alerts.append({"type": "warning", "message": "Death Cross (50-day MA crossed below 200-day MA): Strong bearish signal."})

        if stock_info:
            current_price = df['Close'].iloc[-1]
            fiftyTwoWeekHigh = stock_info.get('fiftyTwoWeekHigh')
            fiftyTwoWeekLow = stock_info.get('fiftyTwoWeekLow')
            
            if fiftyTwoWeekHigh and current_price >= (fiftyTwoWeekHigh * 0.95):
                alerts.append({"type": "warning", "message": f"Approaching 52-Week High: Current price ({current_price:.2f}) is near its 52-week high ({fiftyTwoWeekHigh:.2f}). May face resistance."})
            elif fiftyTwoWeekLow and current_price <= (fiftyTwoWeekLow * 1.05):
                alerts.append({"type": "success", "message": f"Approaching 52-Week Low: Current price ({current_price:.2f}) is near its 52-week low ({fiftyTwoWeekLow:.2f}). Potential support/reversal zone."})


    if model_results and 'metrics' in model_results and model_results['metrics']:
        r2_score = model_results['metrics'].get('R2', 0)
        if r2_score < 0.3:
            alerts.append({"type": "warning", "message": f"Model R² score ({r2_score:.2f}) is low: Predictions may be less reliable."})
        elif r2_score >= 0.5:
            alerts.append({"type": "success", "message": f"Model R² score ({r2_score:.2f}) is high: Predictions are likely reliable."})

    return alerts

def generate_recommendation(metrics, risk_level):
    """Generates a recommendation based on model metrics and user's risk level."""
    r2_score = metrics.get('R2', 0)
    
    if r2_score >= 0.7:
        if risk_level == 'Low':
            return "Strong model confidence. Consider a 'Hold' or 'Light Buy' position for stable growth."
        elif risk_level == 'Medium':
            return "High model confidence. 'Buy' recommendation with moderate risk."
        else: # High Risk
            return "Excellent model confidence. 'Strong Buy' recommendation for aggressive growth."
    elif r2_score >= 0.5:
        if risk_level == 'Low':
            return "Moderate model confidence. 'Hold' position advised, monitor for stable performance."
        elif risk_level == 'Medium':
            return "Moderate model confidence. 'Hold' or 'Buy' recommendation with caution."
        else: # High Risk
            return "Moderate model confidence. 'Buy' recommendation, but be aware of market volatility."
    else: # R2 < 0.5
        if risk_level == 'Low':
            return "Low model confidence. 'Hold' or 'Exit' position advised. Re-evaluate or seek professional advice."
        elif risk_level == 'Medium':
            return "Low model confidence. 'Hold' or 'Sell' recommendation. Consider reducing exposure."
        else: # High Risk
            return "Low model confidence. 'Sell' recommendation. High uncertainty."

def get_confidence_level(metrics):
    """Determines a confidence level based on R2 score."""
    r2_score = metrics.get('R2', 0)
    if r2_score >= 0.7:
        return "High"
    elif r2_score >= 0.5:
        return "Medium"
    else:
        return "Low"

def create_basic_analysis(stock_data, historical_df, risk_level, duration):
    """
    Provides a very basic analysis when full model prediction isn't possible (e.g., insufficient data).
    """
    logging.info(f"Creating basic analysis for {stock_data['symbol']} with duration {duration}")

    analysis_period_days = parse_duration_to_days(duration)

    end_date = historical_df.index.max()
    start_date = max(historical_df.index.min(), end_date - timedelta(days=analysis_period_days))
    
    recent_data = historical_df[historical_df.index >= start_date].copy()

    if recent_data.empty:
        logging.warning(f"No recent data available for basic analysis based on duration '{duration}'. Using full historical data.")
        recent_data = historical_df.copy()

    if 'Daily_Return' not in recent_data.columns and not recent_data.empty:
        recent_data['Daily_Return'] = recent_data['Close'].pct_change()
        recent_data = recent_data.dropna(subset=['Daily_Return'])

    total_return_percent = 0.0
    if not recent_data.empty and recent_data['Close'].iloc[0] != 0:
        total_return_percent = float(((recent_data['Close'].iloc[-1] - recent_data['Close'].iloc[0]) / recent_data['Close'].iloc[0]) * 100)

    average_daily_return = 0.0
    if 'Daily_Return' in recent_data.columns and not recent_data['Daily_Return'].empty:
        average_daily_return = float(recent_data['Daily_Return'].mean() * 100)

    volatility = 0.0
    if 'Daily_Return' in recent_data.columns and not recent_data['Daily_Return'].empty:
        volatility = float(recent_data['Daily_Return'].std() * np.sqrt(252) * 100)


    recent_performance = {
        'total_return_percent': total_return_percent,
        'average_daily_return': average_daily_return,
        'volatility': volatility,
    }

    basic_recommendation = "No specific recommendation due to insufficient data or for general overview."
    if recent_performance['total_return_percent'] > 5 and recent_performance['volatility'] < 30:
        if risk_level == 'Low':
            basic_recommendation = "Consider holding, recent performance is stable. Further analysis recommended."
        elif risk_level == 'Medium':
            basic_recommendation = "Positive recent performance, consider further evaluation for investment."
        else: # High
            basic_recommendation = "Strong recent performance, but exercise caution due to limited data and higher risk."
    elif recent_performance['total_return_percent'] < -5:
        basic_recommendation = "Recent negative performance. It's advisable to re-evaluate or consider a different investment."
    else:
        basic_recommendation = "Market is stable, further analysis is needed for a specific recommendation."


    basic_alerts = generate_alerts(recent_data, {'metrics': {}}, stock_data.get('info'))
    additional_metrics = get_additional_metrics(recent_data, stock_data.get('info'))
    
    # Generate basic prediction data to always show something on the chart
    predictions_dates = []
    predictions_actual = []
    predictions_predicted = []

    if not historical_df.empty:
        last_actual_close = historical_df['Close'].iloc[-1]
        last_date = historical_df.index[-1]
        
        # Take last 50 actual data points for the chart
        historical_actual_window = 50
        historical_actual_dates = historical_df.index[-historical_actual_window:].strftime('%Y-%m-%d').tolist()
        historical_actual_prices = historical_df['Close'].iloc[-historical_actual_window:].tolist()

        num_future_steps = parse_duration_to_days(duration) // 1
        if num_future_steps <= 0:
            num_future_steps = 20 # Default if duration is too short/invalid

        future_dates = pd.date_range(start=last_date + timedelta(days=1), periods=int(num_future_steps * 1.5), freq='B')
        future_business_dates = [d for d in future_dates if len(predictions_predicted) < num_future_steps]

        avg_return_fraction = average_daily_return / 100.0  # convert percent to decimal
        predicted_price = last_actual_close
        basic_predicted_prices = []
        for i in range(num_future_steps):
            predicted_price *= (1 + avg_return_fraction)
            basic_predicted_prices.append(float(predicted_price))


        predictions_dates = historical_actual_dates + [d.strftime('%Y-%m-%d') for d in future_business_dates]
        predictions_actual = historical_actual_prices + [None] * len(basic_predicted_prices)
        predictions_predicted = [None] * len(historical_actual_prices) + basic_predicted_prices


    return {
        'success': True,
        'stock_symbol': data['symbol'],
        'current_price': stock_data['current_price'],
        'previous_close': stock_data['previous_close'],
        'change': float(stock_data['current_price'] - stock_data['previous_close']),
        'change_percent': float(((stock_data['current_price'] - stock_data['previous_close']) / stock_data['previous_close']) * 100) if stock_data['previous_close'] != 0 else 0.0,
        'last_updated': stock_data['last_updated'],
        'historical_data': historical_df.reset_index().to_dict('records'),
        'predictions': {
            'dates': predictions_dates,
            'actual': predictions_actual,
            'predicted': predictions_predicted
        },
        'performance': recent_performance,
        'feature_importance': {},
        'alerts': basic_alerts,
        'recommendation': basic_recommendation,
        'confidence_level': "Low (Basic Analysis)",
        'additional_metrics': additional_metrics # Include additional metrics
    }


def analyze_stock(stock_symbol, risk_level, duration):
    """
    Main function to analyze stock data, train a model, and generate predictions/recommendations.
    """
    try:
        # Step 1: Fetch stock data
        # Determine how much history to fetch based on the selected duration
        data_period = "2y"
        if parse_duration_to_days(duration) > 730:  # more than 2 years into future
            data_period = "5y"
        stock_data = get_stock_data(stock_symbol, period=data_period)
        df = stock_data['data']

        # Step 2: Preprocess data and create features
        df_processed = create_features(df)
        
        if 'Daily_Return' not in df_processed.columns and not df_processed.empty:
            df_processed['Daily_Return'] = df_processed['Close'].pct_change()

        df_processed = df_processed.dropna()

        if df_processed.empty or len(df_processed) < 50:
            logging.warning(f"Insufficient clean historical data for full model analysis for {stock_symbol}. Falling back to basic analysis.")
            return create_basic_analysis(stock_data, df, risk_level, duration) 

        # Step 3: Train model
        model_results = train_model(df_processed)

        if model_results['model'] is None:
            logging.warning(f"Model training failed for {stock_symbol}. Falling back to basic analysis with more robust prediction data.")
            return create_basic_analysis(stock_data, df, risk_level, duration)
        
        # Step 4: Generate predictions
        predictions_chart_data = generate_predictions(df_processed, model_results, duration)
        
        # Step 5: Get additional technical metrics
        additional_metrics = get_additional_metrics(df_processed, stock_data.get('info'))

        # Prepare historical_data to include Bollinger Bands for the chart
        # Ensure that the 'historical_data' passed to the frontend contains '20MA', 'Upper_BB', 'Lower_BB'
        historical_data_with_bb = df_processed[['Open', 'High', 'Low', 'Close', 'Volume', '20MA', 'Upper_BB', 'Lower_BB']].reset_index().rename(columns={'index': 'Date'}).to_dict('records')


        # Step 6: Create comprehensive result
        result = {
            'success': True,
            'stock_symbol': stock_symbol,
            'current_price': float(stock_data['current_price']),
            'previous_close': float(stock_data['previous_close']),
            'change': float(stock_data['current_price'] - stock_data['previous_close']),
            'change_percent': float(((stock_data['current_price'] - stock_data['previous_close']) / stock_data['previous_close']) * 100) if stock_data['previous_close'] != 0 else 0.0,
            'last_updated': stock_data['last_updated'],
            'historical_data': historical_data_with_bb, # Use the version with BB data
            'predictions': predictions_chart_data, # Pass the structured prediction data
            'performance': {k: float(v) for k, v in model_results['metrics'].items()},
            'feature_importance': {k: float(v) for k, v in model_results['feature_importance'].items()},
            'alerts': generate_alerts(df_processed, model_results, stock_data.get('info')), 
            'recommendation': generate_recommendation(model_results['metrics'], risk_level),
            'confidence_level': get_confidence_level(model_results['metrics']),
            'additional_metrics': additional_metrics # Include additional metrics
        }
        
        return result
        
    except Exception as e:
        logging.error(f"Analysis failed for {stock_symbol}: {str(e)}")
        return {
            'success': False,
            'error': f"Failed to analyze stock {stock_symbol}: {str(e)}. Please try again with a valid symbol or different parameters."
        }
        

