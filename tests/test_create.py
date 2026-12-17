"""Regression tests for generating a tour beside a project-scoped skill."""

import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "skills/immersive-property-tour/scripts" / "create.py"


class CreateTourTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.lock = self.root / "skills-lock.json"
        self.lock.write_bytes(b'{"version": 1, "skills": {}}\n')
        self.skill = self.root / ".agents/skills/immersive-property-tour/SKILL.md"
        self.skill.parent.mkdir(parents=True)
        self.skill.write_text("installed skill")

    def create(self, *args):
        lock_bytes = self.lock.read_bytes()
        result = subprocess.run(
            [sys.executable, str(SCRIPT), ".", *args],
            cwd=self.root,
            capture_output=True,
            text=True,
        )
        self.assertEqual(self.lock.read_bytes(), lock_bytes)
        self.assertEqual(self.skill.read_text(), "installed skill")
        return result

    def test_inputs_in_project_root(self):
        source = self.root / "inputs/plan.pdf"
        source.parent.mkdir()
        source.write_bytes(b"plan fixture")
        result = self.create("--inputs", "./inputs")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertTrue((self.root / "package.json").is_file())
        sources = json.loads((self.root / "private/sources.json").read_text())
        self.assertEqual([item["file"] for item in sources], ["plan.pdf"])
        self.assertEqual(source.read_bytes(), b"plan fixture")

    def test_demo_in_project_root(self):
        result = self.create("--demo")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertTrue((self.root / "package-lock.json").is_file())
        self.assertTrue(
            json.loads((self.root / "private/property.json").read_text())["demo"]
        )

    def test_existing_project_is_untouched(self):
        existing = self.root / "package-lock.json"
        existing.write_text("existing content")
        result = self.create("--demo")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Existing project files were left untouched", result.stderr)
        self.assertEqual(existing.read_text(), "existing content")
        self.assertFalse((self.root / "package.json").exists())
