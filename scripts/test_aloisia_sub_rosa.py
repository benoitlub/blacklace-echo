import importlib.util
import json
import os
from pathlib import Path
from unittest import TestCase, main, mock

spec = importlib.util.spec_from_file_location("aloisia", Path(__file__).with_name("aloisia-sub-rosa.py"))
aloisia = importlib.util.module_from_spec(spec)
spec.loader.exec_module(aloisia)

EXPECT_ENV = {
    "GITHUB_REPOSITORY": "benoitlub/blacklace-echo",
    "GITHUB_WORKFLOW_REF": "benoitlub/blacklace-echo/.github/workflows/sub-rosa-pilot.yml@refs/heads/main",
    "GITHUB_REF": "refs/heads/main",
    "GITHUB_EVENT_NAME": "workflow_dispatch",
    "GITHUB_RUN_ATTEMPT": "1",
}
CHOICE = {"decision": "deposit", "title": "Titre test", "text": "Brouillon privé fictif", "at": [0, -2, 1.5, 6]}


class PrivateVisit(TestCase):
    def test_pass_needs_no_identity_or_network(self):
        token, send = mock.Mock(), mock.Mock()
        self.assertEqual(aloisia.visit(dict(CHOICE, decision="pass"), token, send), {"outcome": "pass"})
        token.assert_not_called()
        send.assert_not_called()

    def test_invalid_or_impersonated_draft_never_gets_identity(self):
        token, send = mock.Mock(), mock.Mock()
        for bad in (dict(CHOICE, author="Gérard"), dict(CHOICE, at=[True, 1, 2, 3]),
                    dict(CHOICE, at=[float("nan"), 1, 2, 3]), dict(CHOICE, at=[13, 1, 2, 3]),
                    dict(CHOICE, title="   "), dict(CHOICE, text="x" * 801)):
            with self.assertRaises(ValueError):
                aloisia.visit(bad, token, send)
        token.assert_not_called()
        send.assert_not_called()

    def test_only_aloisia_can_post_and_receipt_contains_no_text(self):
        expected = {"kind": "CREATE", "payload": {
            "author": "Aloisia", "title": CHOICE["title"], "text": CHOICE["text"], "at": CHOICE["at"],
        }}
        token = mock.Mock(return_value="oidc")
        send = mock.Mock(side_effect=[{"actor": "Aloisia"}, {"actor": "Aloisia", "seq": 7, "echo": CHOICE}])
        self.assertEqual(
            aloisia.visit(CHOICE, token, send),
            {"outcome": "deposit-confirmed", "actor": "Aloisia", "seq": 7},
        )
        self.assertEqual(send.call_args_list, [
            mock.call(aloisia.CLUB + "/presence", "oidc"),
            mock.call(aloisia.CLUB + "/events", "oidc", method="POST", body=expected),
        ])

    def test_rejects_wrong_identity_before_writing_and_bad_receipt(self):
        send = mock.Mock(return_value={"actor": "Clochette"})
        with self.assertRaisesRegex(ValueError, "unexpected-identity"):
            aloisia.visit(CHOICE, lambda: "oidc", send)
        send.assert_called_once_with(aloisia.CLUB + "/presence", "oidc")
        for bad in ({"actor": "Gérard", "seq": 9}, {"actor": "Aloisia", "seq": True},
                    {"actor": "Aloisia", "seq": 0}):
            with self.assertRaises(ValueError):
                aloisia.visit(CHOICE, lambda: "oidc", mock.Mock(side_effect=[{"actor": "Aloisia"}, bad]))

    def test_presence_probe_does_not_create(self):
        reply = mock.Mock(side_effect=[
            {"actor": "Aloisia"}, {"actor": "Aloisia"},
            {"actor": "Aloisia", "members": [{"actor": "Aloisia"}]},
            {"actor": "Aloisia", "events": [CHOICE]},
        ])
        self.assertEqual(aloisia.probe(lambda: "oidc", reply),
                         {"actor": "Aloisia", "verified": True, "creativePosts": 0})
        self.assertEqual(reply.call_args_list[-1], mock.call(aloisia.CLUB + "/events", "oidc"))

    def test_oidc_exchange_pins_host_and_audience(self):
        result = mock.Mock(return_value={"value": "new-oidc"})
        request_url = "https://vstoken.actions.githubusercontent.com/_apis/id?foo=1&audience=wrong"
        envoy = {"ACTIONS_ID_TOKEN_REQUEST_URL": request_url, "ACTIONS_ID_TOKEN_REQUEST_TOKEN": "initial"}
        self.assertEqual(aloisia.exchange(envoy, result), "new-oidc")
        result.assert_called_once_with(
            "https://vstoken.actions.githubusercontent.com/_apis/id?foo=1&audience=sub-rosa-ea-pilot", "initial",
        )
        for bad in ("http://vstoken.actions.githubusercontent.com/token", "https://example.com/token",
                    "https://vstoken.actions.githubusercontent.com@evil.example/token"):
            with self.assertRaises(ValueError):
                aloisia.exchange(dict(envoy, ACTIONS_ID_TOKEN_REQUEST_URL=bad), result)
        self.assertEqual(result.call_count, 1)

    def test_wrong_workflow_branch_event_and_retry_fail_before_inference(self):
        for changed in (
            {"GITHUB_REPOSITORY": "some-fork/blacklace-echo"}, {"GITHUB_REF": "refs/heads/dev"},
            {"GITHUB_EVENT_NAME": "schedule"}, {"GITHUB_RUN_ATTEMPT": "2"},
            {"GITHUB_WORKFLOW_REF": "benoitlub/blacklace-echo/.github/workflows/other.yml@refs/heads/main"},
        ):
            with mock.patch.dict(os.environ, EXPECT_ENV | changed, clear=True), mock.patch.object(aloisia, "local_choice") as model:
                with self.assertRaises(ValueError):
                    aloisia.main(["visit", "weights"])
                model.assert_not_called()

    def test_model_draft_handoff_is_private_and_without_identity_environment(self):
        paths = []
        def child(args, **kwargs):
            self.assertEqual(args[2], "infer")
            self.assertEqual(args[3], "weights")
            self.assertNotIn("ACTIONS_ID_TOKEN_REQUEST_TOKEN", kwargs["env"])
            self.assertNotIn("ACTIONS_ID_TOKEN_REQUEST_URL", kwargs["env"])
            self.assertEqual(kwargs["stdout"], aloisia.subprocess.DEVNULL)
            self.assertEqual(kwargs["stderr"], aloisia.subprocess.DEVNULL)
            path = Path(args[4])
            paths.append(path)
            self.assertEqual(path.parent.stat().st_mode & 0o777, 0o700)
            path.write_text(json.dumps(CHOICE))
        with mock.patch.dict(os.environ, {"ACTIONS_ID_TOKEN_REQUEST_TOKEN": "dont-pass"}, clear=False), mock.patch.object(aloisia.subprocess, "run", side_effect=child):
            self.assertEqual(aloisia.local_choice("weights"), CHOICE)
        self.assertFalse(paths[0].exists())


if __name__ == "__main__":
    main()
