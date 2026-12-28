// syntax="ts|py|go|…|diff" (TSVG 0.12): code text → rich markup with one colour per
// token. A port of the reference `syntaxMarkup` (web/tsvg-core.js); same output.

const _c = 'break case catch class const continue default do else enum extends false finally for if import in new null return static super switch this throw true try void while';
final Map<String, String> _kw = () {
  final m = <String, String>{
    'js': '$_c async await delete export from function instanceof let of typeof var yield undefined',
    'py': 'and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield self',
    'go': 'break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var nil true false',
    'dart': '$_c abstract as async await dynamic extends factory final get implements is late library mixin on part required set show sealed typedef var with yield',
    'rust': 'as async await break const continue crate else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while',
    'java': '$_c abstract boolean byte char double final float implements instanceof int interface long native package private protected public short synchronized throws transient var',
    'kotlin': '$_c as by data fun in interface internal is object open override private protected public sealed suspend typealias val var when',
    'swift': '$_c as associatedtype defer extension fileprivate func guard inout internal is let mutating nil open operator private protocol public repeat self Self some struct typealias var where',
    'c': '$_c auto char double extern float goto inline int long register short signed sizeof struct typedef union unsigned volatile include define',
    'sh': 'if then else elif fi for while until do done case esac in function return export local readonly echo exit set unset source cd',
    'sql': 'select from where and or not insert into values update set delete create table index join left right inner outer full on group by order having limit offset as null is in like between returning primary key foreign references distinct union all case when then else end begin commit',
    'css': 'important',
  };
  m['ts'] = '${m['js']} interface type implements private public protected readonly declare as keyof namespace abstract satisfies never unknown any';
  return m;
}();
const _alias = {
  'javascript': 'js', 'jsx': 'js', 'mjs': 'js', 'typescript': 'ts', 'tsx': 'ts', 'svelte': 'ts', 'vue': 'ts', 'python': 'py', 'golang': 'go', 'rs': 'rust',
  'kt': 'kotlin', 'cpp': 'c', 'c++': 'c', 'h': 'c', 'cs': 'java', 'csharp': 'java', 'bash': 'sh', 'zsh': 'sh', 'shell': 'sh', 'console': 'sh',
  'yml': 'yaml', 'xml': 'html', 'svg': 'html', 'tsvg': 'html', 'scss': 'css', 'patch': 'diff',
};
const _pal = {
  'dark': {'kw': '#ff7b72', 'str': '#a5d6ff', 'com': '#8b949e', 'num': '#79c0ff', 'fn': '#d2a8ff', 'type': '#ffa657', 'add': '#3fb950', 'del': '#f85149', 'meta': '#d2a8ff'},
  'light': {'kw': '#cf222e', 'str': '#0a3069', 'com': '#6e7781', 'num': '#0550ae', 'fn': '#8250df', 'type': '#953800', 'add': '#1a7f37', 'del': '#cf222e', 'meta': '#8250df'},
};

final _escRe = RegExp(r'[\\*`=\[]');
String _esc(String t) => t.replaceAllMapped(_escRe, (m) => '\\${m[0]}');
String _tok(String t, String? c) => c != null && !t.contains(']') && !t.contains('\n') ? '[$t]($c)' : _esc(t);
final _word = RegExp(r'[\w$]');
final _num = RegExp(r'(?:0x[0-9a-f_]+|[0-9][0-9_]*(?:\.[0-9_]+)?(?:e[-+]?[0-9]+)?)[a-z]*', caseSensitive: false);
final _ident = RegExp(r'[A-Za-z_$@][\w$-]*');
final _identStrict = RegExp(r'[A-Za-z_$@][\w$]*');
final _tag = RegExp(r'</?[A-Za-z][\w:.-]*');

/// Code [src] in [lang] → rich markup (`[token](#colour)`, everything else escaped).
String syntaxMarkup(String src, String lang, bool dark) {
  lang = lang.toLowerCase();
  if (lang.contains('.')) lang = lang.substring(lang.lastIndexOf('.') + 1); // a file name works too
  lang = _alias[lang] ?? lang;
  final p = _pal[dark ? 'dark' : 'light']!;
  if (lang == 'diff') {
    return src
        .split('\n')
        .map((l) => _tok(l, l.startsWith('+') ? p['add'] : l.startsWith('-') ? p['del'] : l.startsWith('@@') ? p['meta'] : null))
        .join('\n');
  }
  final kw = (_kw[lang] ?? (lang == 'json' || lang == 'yaml' || lang == 'html' ? '' : _kw['ts']!)).split(' ').where((w) => w.isNotEmpty).toSet();
  final ci = lang == 'sql';
  final hashCom = const ['py', 'sh', 'yaml'].contains(lang), dashCom = lang == 'sql';
  final slashCom = !const ['py', 'sh', 'yaml', 'sql', 'html', 'json'].contains(lang);
  final out = StringBuffer();
  var plain = StringBuffer();
  void flush() {
    if (plain.isNotEmpty) {
      out.write(_esc(plain.toString()));
      plain = StringBuffer();
    }
  }

  void emit(String t, String? c) {
    flush();
    out.write(t.split('\n').map((x) => _tok(x, c)).join('\n'));
  }

  bool isWord(int i) => i >= 0 && _word.hasMatch(src[i]);
  final n = src.length;
  var i = 0;
  while (i < n) {
    final ch = src[i];
    final two = i + 2 <= n ? src.substring(i, i + 2) : ch;
    if ((slashCom && two == '//') || (hashCom && ch == '#') || (dashCom && two == '--')) {
      var j = src.indexOf('\n', i);
      if (j < 0) j = n;
      emit(src.substring(i, j), p['com']);
      i = j;
      continue;
    }
    if ((slashCom || lang == 'css') && two == '/*') {
      var j = src.indexOf('*/', i + 2);
      j = j < 0 ? n : j + 2;
      emit(src.substring(i, j), p['com']);
      i = j;
      continue;
    }
    if (lang == 'html' && src.startsWith('<!--', i)) {
      var j = src.indexOf('-->', i + 4);
      j = j < 0 ? n : j + 3;
      emit(src.substring(i, j), p['com']);
      i = j;
      continue;
    }
    if (ch == '"' || ch == "'" || (ch == '`' && lang != 'sh' && lang != 'sql')) {
      var j = i + 1;
      while (j < n && src[j] != ch && !(src[j] == '\n' && ch != '`')) {
        j += src[j] == '\\' ? 2 : 1;
      }
      j = j + 1 > n ? n : j + 1;
      final t = src.substring(i, j);
      emit(t, lang == 'json' && RegExp(r'^\s*:').hasMatch(src.substring(j)) ? p['fn'] : p['str']);
      i = j;
      continue;
    }
    if (lang == 'html' && ch == '<') {
      final m = _tag.matchAsPrefix(src, i);
      if (m != null) {
        emit(m[0]!, p['kw']);
        i += m[0]!.length;
        continue;
      }
    }
    if (RegExp(r'[0-9]').hasMatch(ch) && !isWord(i - 1)) {
      final m = _num.matchAsPrefix(src, i)!;
      emit(m[0]!, p['num']);
      i += m[0]!.length;
      continue;
    }
    if (RegExp(r'[A-Za-z_$@]').hasMatch(ch) && !isWord(i - 1)) {
      var w = _ident.matchAsPrefix(src, i)![0]!;
      if (lang != 'css' && lang != 'html' && lang != 'yaml') w = _identStrict.matchAsPrefix(w)![0]!;
      final rest = src.substring(i + w.length);
      bool next(String re) => RegExp('^\\s*$re').hasMatch(rest);
      final String? c = kw.contains(ci ? w.toLowerCase() : w)
          ? p['kw']
          : lang == 'yaml' && next(':')
              ? p['fn']
              : lang == 'html' && next('=')
                  ? p['fn']
                  : lang == 'css' && next(':')
                      ? p['fn']
                      : next(r'\(') && lang != 'html' && lang != 'yaml'
                          ? p['fn']
                          : RegExp(r'^[A-Z][a-z0-9]').hasMatch(w) && !const ['py', 'sh', 'sql', 'yaml', 'json', 'html', 'css'].contains(lang)
                              ? p['type']
                              : (lang == 'json' || lang == 'yaml') && RegExp(r'^(true|false|null)$').hasMatch(w)
                                  ? p['kw']
                                  : null;
      if (c != null) {
        emit(w, c);
      } else {
        plain.write(w);
      }
      i += w.length;
      continue;
    }
    plain.write(ch);
    i++;
  }
  flush();
  return out.toString();
}
