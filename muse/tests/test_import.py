import importlib.util
import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, Mock, patch

ROOT = Path(__file__).resolve().parents[2]

class MuseImportTest(unittest.TestCase):
    def test_failed_synthesis_never_generates_a_tone(self):
        for name in ('muse/ferramentas/voz.py', 'muse/exemplo/01_voz.py'):
            with self.subTest(source=name), tempfile.TemporaryDirectory() as tmp:
                spec = importlib.util.spec_from_file_location('voice_under_test', ROOT / name)
                module = importlib.util.module_from_spec(spec)
                spec.loader.exec_module(module)
                fallback = Mock(side_effect=AssertionError('tone fallback invoked'))
                with patch.object(module, 'PASTA', Path(tmp)), patch.object(module, 'FALAS', ['Teste']), patch.object(module, 'gerar_fala_edge', AsyncMock(side_effect=ConnectionError('offline'))), patch.object(module, 'gerar_fala_fallback', fallback):
                    with self.assertRaises(RuntimeError):
                        module.main()
                    fallback.assert_not_called()
                    self.assertFalse((Path(tmp) / 'voz.wav').exists())

    def test_workflow_does_not_interpolate_untrusted_text_in_shell(self):
        data = (ROOT / '.github/workflows/muse-gerar-voz.yml').read_text()
        command = next(line for line in data.splitlines() if 'run: edge-tts' in line)
        self.assertNotIn('${{', command)
        self.assertIn('"$TEXTO"', command)
        self.assertIn('"$VOZ"', command)

    def test_clone_requires_explicit_reference_and_permission(self):
        data = (ROOT / '.github/workflows/muse-clonar-voz.yml').read_text()
        self.assertNotIn('default: "muse/exemplos/voz-referencia/antonio-referencia.wav"', data)
        self.assertIn('autorizada:', data)
        self.assertIn('inputs.autorizada', data)

if __name__ == '__main__':
    unittest.main()
