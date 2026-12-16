import os
from itsdangerous import URLSafeTimedSerializer

def _serializer():
    return URLSafeTimedSerializer(os.environ.get("TOKEN_SECRET_KEY") or os.environ.get("FLASK_SECRET_KEY", "CHANGE_ME_FOR_LOCAL_DEVELOPMENT"))

def endata(data):
    return _serializer().dumps(data)

def dndata(data):
    return _serializer().loads(data, max_age=600)
