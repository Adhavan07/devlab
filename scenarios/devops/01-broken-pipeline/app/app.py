from flask import Flask, jsonify
app = Flask(__name__)

@app.route('/health')
def health():
    return jsonify({"status": "ok", "service": "demo-api", "version": "1.0.0"})

@app.route('/')
def index():
    return jsonify({"message": "Demo API is running"})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)
