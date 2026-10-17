# test_gemini.py: checks that the Gemini key in Backend/.env works, before the demo.
# Run from the Backend folder (with .venv active):
#   python -m app.test_gemini
# It lists the Gemini "flash" models your key can use, asks one a tiny question
# using a sample verified tip, and prints the answer. It never prints the key.

from .gemini import api_key, candidate_models, generate, list_flash_models


def main():
    """Checks the key, the models, and one real answer."""
    if not api_key():
        print("GEMINI_API_KEY is empty in Backend/.env.")
        print("Get a free key at https://aistudio.google.com/apikey, paste it after GEMINI_API_KEY=, save, run again.")
        return
    print("Key found (not shown). Asking Google which models it can use...")
    try:
        models = list_flash_models()
        print("Flash models available:", ", ".join(models[:6]) or "none")
    except Exception as err:
        print(f"Couldn't list models: {err}")
        print("Check the key is copied fully (starts with 'AIza') and has no spaces.")
        return
    print("Will try, in order:", ", ".join(candidate_models()))

    prompt = (
        "Answer using ONLY this verified tip, cite it as [1], one sentence.\n"
        "[1] Closest xerox: Nagneshi is the nearest xerox and stationery shop to the PES main gate.\n"
        "Question: Where can I print near campus?"
    )
    text, model_or_reason = generate(prompt)
    if text:
        print(f"\nWORKS with {model_or_reason}:\n  {text}")
        print("\nAsk SettleIn will now write answers with Gemini. Restart the backend if it's running.")
    else:
        print(f"\nGemini didn't answer: {model_or_reason}")
        print("429 = free quota used up for now (wait a minute); 400/403 = key problem.")
        print("Ask SettleIn still works without Gemini by quoting the best verified tip.")


if __name__ == "__main__":
    main()
