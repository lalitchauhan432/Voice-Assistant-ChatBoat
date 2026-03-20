"""
Chanakya — AI Voice Assistant (Flask Web App)
"""

from flask import Flask, render_template, request, jsonify
import wikipedia
import pyjokes
import datetime
import random

app = Flask(__name__)

# -- Conversation responses --

CONVERSATION_RESPONSES = {
    "hello": [
        "Hello! How can I assist you today?",
        "Hi there! What can I do for you?",
        "Hey! Great to see you. How can I help?",
    ],
    "how are you": [
        "I'm just a program, but I'm doing great! How about you?",
        "I'm fine, thank you for asking!",
        "Doing wonderfully! Ready to assist you.",
    ],
    "thank you": [
        "You're welcome!",
        "No problem, happy to help!",
        "Anytime!",
    ],
    "who are you": [
        "I'm Chanakya, your virtual assistant.",
        "I'm your helpful assistant, Chanakya!",
    ],
    "what can you do": [
        "I can play songs, tell the time, search Wikipedia, crack jokes, and chat with you!",
        "I can assist you with playing music, giving you information, telling jokes, or just chatting!",
    ],
    "bye": [
        "Goodbye! Have a great day!",
        "See you later! Take care!",
    ],
}


# -- Routes --

@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/command", methods=["POST"])
def handle_command():
    """Central command handler - mirrors original run_alexa() logic."""
    data = request.get_json(force=True)
    command = data.get("command", "").lower().strip()

    if not command:
        return jsonify({"text": "I didn't catch that. Could you try again?", "type": "error"})

    # 1. Conversational responses
    for key, responses in CONVERSATION_RESPONSES.items():
        if key in command:
            return jsonify({"text": random.choice(responses), "type": "chat"})

    # 2. Play on YouTube
    if "play" in command:
        song = command.replace("play", "").strip()
        if not song:
            return jsonify({"text": "What would you like me to play?", "type": "chat"})
        url = f"https://www.youtube.com/results?search_query={song.replace(' ', '+')}"
        return jsonify({
            "text": f"Playing {song} on YouTube",
            "type": "play",
            "url": url,
            "song": song,
        })

    # 3. Current time
    if "time" in command:
        now = datetime.datetime.now().strftime("%I:%M %p")
        return jsonify({"text": f"Current time is {now}", "type": "time"})

    # 4. Wikipedia search
    if "search" in command or "wikipedia" in command or "who is" in command or "what is" in command:
        query = command
        for word in ["search", "wikipedia", "who is", "what is", "tell me about"]:
            query = query.replace(word, "")
        query = query.strip()
        if not query:
            return jsonify({"text": "What would you like me to search for?", "type": "chat"})
        try:
            summary = wikipedia.summary(query, sentences=3)
            page = wikipedia.page(query)
            images = page.images
            thumb = ""
            for img in images:
                if img.lower().endswith((".jpg", ".jpeg", ".png", ".svg")):
                    thumb = img
                    break
            return jsonify({
                "text": summary,
                "type": "wikipedia",
                "title": page.title,
                "url": page.url,
                "thumbnail": thumb,
            })
        except wikipedia.exceptions.DisambiguationError as e:
            options = ", ".join(e.options[:5])
            return jsonify({
                "text": f"That topic is ambiguous. Did you mean: {options}?",
                "type": "chat",
            })
        except wikipedia.exceptions.PageError:
            return jsonify({"text": f"I couldn't find a Wikipedia page for '{query}'.", "type": "chat"})
        except Exception as e:
            return jsonify({"text": f"Something went wrong while searching: {str(e)}", "type": "error"})

    # 5. Date (fun easter egg)
    if "date" in command:
        return jsonify({"text": "Sorry, I have a headache.", "type": "chat"})

    # 6. Joke
    if "joke" in command:
        joke = pyjokes.get_joke()
        return jsonify({"text": joke, "type": "joke"})

    # 7. Stop
    if "stop" in command or "exit" in command or "quit" in command:
        return jsonify({"text": "Goodbye! Shutting down.", "type": "stop"})

    # 8. Fallback
    return jsonify({"text": "I didn't understand that. Can you say it again?", "type": "chat"})


# -- Run --

if __name__ == "__main__":
    print("\n  Chanakya is running at  http://127.0.0.1:5000\n")
    app.run(debug=True, port=5000)
