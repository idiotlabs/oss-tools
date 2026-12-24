import 'package:kohangul/kohangul.dart';

void main() {
  const titles = ['삼국지', '어린 왕자', '소나기'];
  final matches = titles.where((t) => choseongIncludes(t, 'ㅅㄱ'));
  if (matches.length != 1 || matches.single != '삼국지') {
    throw StateError('Unexpected search results');
  }
  print('${josa(matches.single, "이/가")} 검색되었습니다.');
  print('${josa("서울", "으로/로")} 이동합니다.');
}
