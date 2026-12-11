#!/bin/bash
# Отправка изменённых URL в IndexNow (Bing). Использование: tools/indexnow.sh /pdf-to-excel/ [ещё-пути...]
# URL всегда на www.devexthub.com (canonical); apex не отвечает (нет SSL).
KEY=e55b52557fa6c284f21a79be51365b10
HOST=www.devexthub.com
URLS=("$@")
[ ${#URLS[@]} -eq 0 ] && mapfile -t URLS < <(grep -o '<loc>[^<]*' sitemap.xml | sed 's|<loc>||' | sed 's|https://\(www\.\)\?devexthub\.com||')
JSON="{\"host\":\"$HOST\",\"key\":\"$KEY\",\"keyLocation\":\"https://$HOST/$KEY.txt\",\"urlList\":["
first=1
for u in "${URLS[@]}"; do
  case $u in https://*) full=$u;; *) full="https://$HOST$u";; esac
  [ $first = 0 ] && JSON+=","
  JSON+="\"$full\""; first=0
done
JSON+="]}"
curl -s -X POST "https://api.indexnow.org/IndexNow" -H "Content-Type: application/json; charset=utf-8" -d "$JSON" -w "HTTP %{http_code}\n"
