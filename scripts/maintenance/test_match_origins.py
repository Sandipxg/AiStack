"""Offline CLI regression tests using a synthetic project and upstreams."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


class MatchOriginsTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.project = self.root / "project with spaces"
        self.sources = self.root / "upstreams with spaces"
        self.script = self.project / "scripts/maintenance/match-origins.py"
        self.script.parent.mkdir(parents=True)
        shutil.copyfile(Path(__file__).with_name("match-origins.py"), self.script)
        self.catalog = self.project / "src/content/data/rules/instructions.json"
        self.library = self.project / "src/content/data/prompts/library.json"
        self.ui = self.project / "src/content/data/ui-kit.json"
        self.write_json(self.catalog, [{"slug": "sample", "title": "Sample", "content": "fixture example text"}])
        self.write_json(self.library, [{"title": "Fixture Café", "prompt": "example text"}])
        self.write_json(self.ui, [])
        licenses = self.project / "third-party"
        licenses.mkdir()
        for pack in ["instructions", "library"]:
            (licenses / f"{pack}.LICENSE.txt").write_text(
                f"Source: https://example.invalid/{pack}\nMIT License\n", encoding="utf-8")
        self.candidate = self.sources / "github_awesome-copilot/instructions/sample.md"
        self.candidate.parent.mkdir(parents=True)
        self.candidate.write_text("fixture example text", encoding="utf-8")
        prompts = self.sources / "f_awesome-chatgpt-prompts/prompts.csv"
        prompts.parent.mkdir()
        prompts.write_text("act,prompt\nFixture Café,example text\n", encoding="utf-8")
        (self.sources / "affectui").mkdir()
        self.before = {p: p.read_bytes() for p in [self.catalog, self.library, self.ui]}

    @staticmethod
    def write_json(path, value):
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(value, ensure_ascii=False), encoding="utf-8")

    def run_script(self, *args):
        return subprocess.run([sys.executable, str(self.script), *args],
            cwd=self.root, capture_output=True, text=True, encoding="utf-8")

    def assert_unchanged(self):
        for path, original in self.before.items():
            self.assertEqual(path.read_bytes(), original)

    def test_runs_from_another_directory_with_paths_containing_spaces(self):
        result = self.run_script("--sources", self.sources.name)
        self.assertEqual(result.returncode, 0, result.stderr)
        origin = json.loads(self.catalog.read_text(encoding="utf-8"))[0]["origin"]
        self.assertEqual(origin["path"], "instructions/sample.md")
        self.assertEqual(origin["repo"], "https://example.invalid/instructions")
        self.assertEqual(origin["match"], "high")
        library = json.loads(self.library.read_text(encoding="utf-8"))[0]
        self.assertEqual(library["origin"]["name"], "Fixture Café")

    def test_missing_source_root_does_not_write(self):
        result = self.run_script("--sources", "absent")
        self.assertEqual(result.returncode, 2)
        self.assertIn("missing folder", result.stderr)
        self.assertIn("No catalog data changed", result.stderr)
        self.assert_unchanged()

    def test_missing_late_repository_does_not_write(self):
        (self.sources / "affectui").rmdir()
        result = self.run_script("--sources", self.sources.name)
        self.assertEqual(result.returncode, 2)
        self.assertIn("affectui", result.stderr)
        self.assert_unchanged()

    def test_missing_candidate_folder_does_not_write(self):
        self.candidate.unlink()
        self.candidate.parent.rmdir()
        result = self.run_script("--sources", self.sources.name)
        self.assertEqual(result.returncode, 2)
        self.assertIn("no matching source files for instructions", result.stderr)
        self.assert_unchanged()

    def test_help_is_available_without_sources(self):
        result = self.run_script("--help")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("--sources", result.stdout)
        self.assert_unchanged()


if __name__ == "__main__":
    unittest.main()
