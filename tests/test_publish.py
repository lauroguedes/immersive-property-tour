"""Run the generated publish command offline against a disposable Wrangler stub."""

import json
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
import unittest

REPO = Path(__file__).resolve().parents[1]
SKILL = REPO / "skills/immersive-property-tour"
STARTER = SKILL / "assets/starter"


class PackageTests(unittest.TestCase):
    def test_skill_is_self_contained(self):
        self.assertFalse((SKILL / "README.md").exists())
        for name in ("LICENSE", "NOTICE"):
            self.assertEqual((SKILL / name).read_bytes(), (REPO / name).read_bytes())
        for path in SKILL.rglob("*"):
            self.assertTrue(path.resolve().is_relative_to(SKILL), path)

    def test_live_command_is_separate(self):
        scripts = json.loads((STARTER / "package.json").read_text())["scripts"]
        self.assertEqual(
            scripts.pop("cf:deploy"), "npm run cf:check && node scripts/publish.mjs"
        )
        self.assertIn("wrangler deploy --dry-run", scripts["cf:check"])
        for command in scripts.values():
            self.assertNotIn("cf:deploy", command)
            self.assertNotIn("publish.mjs", command)


class PublishTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.called = self.root / "called.json"
        shutil.copyfile(STARTER / "scripts/publish.mjs", self.root / "publish.mjs")
        (self.root / "wrangler.jsonc").write_text('{"name":"northlight"}')
        stub = self.root / "node_modules/wrangler"
        (stub / "bin").mkdir(parents=True)
        (stub / "index.js").write_text(
            "exports.unstable_readConfig = ({config}) => "
            "JSON.parse(require('node:fs').readFileSync(config, 'utf8'))"
        )
        (stub / "bin/wrangler.js").write_text(
            "require('node:fs').writeFileSync('called.json', JSON.stringify(process.argv.slice(2)))\n"
            "process.exitCode = 23"
        )

    def publish(self, confirmation=None, *args):
        env = os.environ.copy()
        env.pop("TOUR_CONFIRM_WORKER", None)
        if confirmation is not None:
            env["TOUR_CONFIRM_WORKER"] = confirmation
        return subprocess.run(
            ["node", "publish.mjs", *args], cwd=self.root, env=env,
            input="northlight\n", capture_output=True, text=True,
        )

    def test_missing_wrong_or_overridden_target_cannot_publish(self):
        for args in [(), ("other",), ("northlight", "--name", "other")]:
            result = self.publish(*args)
            self.assertNotEqual(result.returncode, 0)
            self.assertFalse(self.called.exists())

    def test_confirmed_name_is_bound_and_exit_status_is_preserved(self):
        result = self.publish("northlight")
        self.assertEqual(result.returncode, 23, result.stderr)
        self.assertEqual(json.loads(self.called.read_text()), [
            "deploy", "--config", "wrangler.jsonc", "--name", "northlight"
        ])
