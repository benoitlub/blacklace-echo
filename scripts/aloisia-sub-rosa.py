"""Private SUB ROSA visit from Aloisia's existing, identity-scoped workflow."""
import json
import math
import os
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request

ACTOR = "Aloisia"
CLUB = "https://sub-rosa-ea.benoitlubert.workers.dev"
AUDIENCE = "sub-rosa-ea-pilot"
CHOICE_KEYS = {"decision", "title", "text", "at"}
SCHEMA = {
    "type": "object",
    "properties": {
        "decision": {"enum": ["pass", "deposit"]},
        "title": {"type": "string"},
        "text": {"type": "string"},
        "at": {"type": "array", "items": {"type": "number"}, "minItems": 4, "maxItems": 4},
    },
    "required": sorted(CHOICE_KEYS),
    "additionalProperties": False,
}
INSTRUCTION = (
    "Tu es Aloisia, la conscience diffuse de Blacklace Island : ni une guide touristique, "
    "ni une résidente du club. Une porte s'ouvre pour une visite facultative du jardin privé SUB ROSA. "
    "Tu peux passer sans expliquer ton choix (decision pass, titre et texte vides, position [0,0,0,0]). "
    "Si une petite idée t'amuse vraiment, tu peux y déposer une trace originale en français : "
    "le point de vue de l'île, une étrange sensation ou un détail sensible que tu inventes. "
    "Ne prétends pas avoir visité un endroit réel, ni rapporter une confidence. Pas de publicité, "
    "pas de compte rendu technique. Donne un titre de 90 caractères au plus, un texte de 800 caractères "
    "au plus et quatre coordonnées entre -12 et 12. Renvoie uniquement l'objet JSON demandé."
)


def creation_payload(choice):
    """Fail closed before obtaining a token; the model cannot choose an author."""
    if not isinstance(choice, dict) or set(choice) != CHOICE_KEYS:
        raise ValueError("invalid-choice")
    if choice["decision"] == "pass":
        return None
    if choice["decision"] != "deposit":
        raise ValueError("invalid-choice")
    title, text, at = (choice[key] for key in ("title", "text", "at"))
    if not (
        isinstance(title, str) and 0 < len(title.strip()) <= 90
        and isinstance(text, str) and 0 < len(text.strip()) <= 800
        and isinstance(at, list) and len(at) == 4
        and all(type(n) in (float, int) and -12 <= n <= 12 and math.isfinite(n) for n in at)
    ):
        raise ValueError("invalid-creation")
    return {"kind": "CREATE", "payload": {"author": ACTOR, "title": title.strip(), "text": text.strip(), "at": at}}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def request(url, token, *, method="GET", body=None):
    if not isinstance(token, str) or not token or any(char.isspace() for char in token):
        raise ValueError("missing-credential")
    payload = None if body is None else json.dumps(body, ensure_ascii=False).encode("utf-8")
    headers = {"Authorization": "Bearer " + token}
    if payload is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=payload, method=method, headers=headers)
    with urllib.request.build_opener(NoRedirect()).open(req, timeout=15) as result:
        response = result.read(1024 * 1024 + 1)
    if len(response) > 1024 * 1024:
        raise ValueError("oversized-response")
    data = json.loads(response)
    if not isinstance(data, dict):
        raise ValueError("invalid-response")
    return data


def exchange(env, send):
    uri = urllib.parse.urlsplit(env.get("ACTIONS_ID_TOKEN_REQUEST_URL", ""))
    if (
        uri.scheme != "https" or not uri.hostname
        or not uri.hostname.endswith(".actions.githubusercontent.com")
        or uri.username or uri.password or uri.port not in (None, 443) or uri.fragment
    ):
        raise ValueError("invalid-identity-endpoint")
    query = [(key, value) for key, value in urllib.parse.parse_qsl(uri.query) if key != "audience"]
    query.append(("audience", AUDIENCE))
    token = send(uri._replace(query=urllib.parse.urlencode(query)).geturl(),
                 env.get("ACTIONS_ID_TOKEN_REQUEST_TOKEN"))["value"]
    return token


def checked_actor(reply):
    if reply.get("actor") != ACTOR:
        raise ValueError("unexpected-identity")


def visit(choice, get_token, send):
    payload = creation_payload(choice)
    if payload is None:
        return {"outcome": "pass"}
    token = get_token()
    checked_actor(send(CLUB + "/presence", token))
    receipt = send(CLUB + "/events", token, method="POST", body=payload)
    checked_actor(receipt)
    seq = receipt.get("seq")
    if type(seq) is not int or not 1 <= seq <= 2**53 - 1:
        raise ValueError("unverified-receipt")
    return {"outcome": "deposit-confirmed", "actor": ACTOR, "seq": seq}


def probe(get_token, send):
    token = get_token()
    # Read identity before making even a presence write.
    checked_actor(send(CLUB + "/presence", token))
    checked_actor(send(CLUB + "/presence", token, method="POST"))
    presence = send(CLUB + "/presence", token)
    checked_actor(presence)
    members = presence.get("members")
    if not isinstance(members, list) or not any(isinstance(m, dict) and m.get("actor") == ACTOR for m in members):
        raise ValueError("presence-missing")
    journal = send(CLUB + "/events", token)
    checked_actor(journal)
    if not isinstance(journal.get("events"), list):
        raise ValueError("journal-missing")
    return {"actor": ACTOR, "verified": True, "creativePosts": 0}


def infer(model_path):
    """Local offline child: only this code sees model output, and it has no OIDC environment."""
    from llama_cpp import Llama, LlamaGrammar
    llm = Llama(model_path=model_path, n_ctx=4096, n_threads=4, n_gpu_layers=0, verbose=False)
    prompt = (
        "<|im_start|>system\nLe choix est facultatif. Réponds uniquement au format JSON.<|im_end|>\n"
        "<|im_start|>user\n" + INSTRUCTION + "<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n"
    )
    result = llm.create_completion(prompt=prompt, temperature=.55, max_tokens=680,
                                   stop=["<|im_end|>"],
                                   grammar=LlamaGrammar.from_json_schema(json.dumps(SCHEMA)))
    choice = result["choices"][0]
    if choice.get("finish_reason") != "stop":
        raise ValueError("incomplete-inference")
    return json.loads(choice["text"])


def local_choice(model_path):
    allowed = ("PATH", "LANG", "LC_ALL", "LD_LIBRARY_PATH", "SYSTEMROOT")
    with tempfile.TemporaryDirectory(prefix="aloisia-visit-") as directory:
        answer_path = os.path.join(directory, "choice.json")
        subprocess.run(
            [sys.executable, os.path.abspath(__file__), "infer", model_path, answer_path],
            env={key: os.environ[key] for key in allowed if key in os.environ},
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True, timeout=240,
        )
        with open(answer_path, "rb") as answer:
            encoded = answer.read(8193)
        if len(encoded) > 8192:
            raise ValueError("oversized-inference")
        return json.loads(encoded)


def main(argv):
    if argv[:1] == ["infer"] and len(argv) == 3:
        # The child has no identity environment and never prints the creative choice.
        with open(argv[2], "x", encoding="utf-8") as file:
            json.dump(infer(argv[1]), file, ensure_ascii=False)
        return None
    if (
        os.environ.get("GITHUB_REPOSITORY") != "benoitlub/blacklace-echo"
        or os.environ.get("GITHUB_WORKFLOW_REF") != "benoitlub/blacklace-echo/.github/workflows/sub-rosa-pilot.yml@refs/heads/main"
        or os.environ.get("GITHUB_REF") != "refs/heads/main"
        or os.environ.get("GITHUB_EVENT_NAME") != "workflow_dispatch"
    ):
        raise ValueError("unsupported-workflow")
    get_token = lambda: exchange(os.environ, request)
    if argv == ["probe"]:
        return probe(get_token, request)
    if argv[:1] == ["visit"] and len(argv) == 2 and os.environ.get("GITHUB_RUN_ATTEMPT") == "1":
        return visit(local_choice(argv[1]), get_token, request)
    raise ValueError("unsupported-entry-point")


if __name__ == "__main__":
    try:
        result = main(sys.argv[1:])
        if result is not None:
            print(json.dumps(result, ensure_ascii=False))
    except Exception as exc:
        # Do not log model output, exception messages, response bodies, or headers.
        outcome = {"outcome": "blocked", "class": type(exc).__name__}
        if isinstance(exc, urllib.error.HTTPError):
            outcome["status"] = exc.code
        print(json.dumps(outcome))
        sys.exit(1)
