// syntax="…" highlighting: the Dart port gives the same markup as the web reference.
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:tsvg/tsvg_core.dart';

void main() {
  final repo = Directory.current.parent.path;
  const cases = [
    ['ts', 'export async function login(req: Request) {\n  const user = await db.find("x", 42); // check\n  return new Response(user);\n}'],
    ['py', 'def f(x):\n    return x * 2  # double\nprint(f"{x}")'],
    ['go', 'func main() {\n\tfmt.Println("hi", 0x1F)\n}'],
    ['sql', 'SELECT id, name FROM users WHERE a = 1 -- one'],
    ['json', '{"a": [1, true, null], "b": "c"}'],
    ['yaml', 'name: tsvg\nversion: 0.12.0 # x'],
    ['html', '<div class="a">hi <!-- c --></div>'],
    ['sh', 'export A=1 && echo "\$A" # done'],
    ['diff', '@@ -1,2 +1,2 @@\n- old\n+ new\n  same'],
    ['css', '.a { color: red !important; } /* c */'],
    ['dart', 'final x = Foo(1); // *bold* [x]'],
    ['src/app/main.py', 'import os  # x'],
  ];
  test('Dart syntaxMarkup == web syntaxMarkup', () {
    for (final dark in [true, false]) {
      final js = Process.runSync('node', [
        '-e',
        "require('$repo/web/tsvg-core.js'); const c = JSON.parse(process.argv[1]); console.log(JSON.stringify(c.map(([l, s]) => globalThis.TSVG.syntaxMarkup(s, l, $dark))))",
        jsonEncode(cases),
      ]);
      expect(js.exitCode, 0, reason: '${js.stderr}');
      final want = (jsonDecode(js.stdout as String) as List).cast<String>();
      for (var k = 0; k < cases.length; k++) {
        expect(syntaxMarkup(cases[k][1], cases[k][0], dark), want[k], reason: '${cases[k][0]} dark=$dark');
      }
    }
  });
}
