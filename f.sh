get(){ curl -sL -m 15 -A 'Mozilla/5.0' -o "$1" -w "$1 %{http_code} %{size_download} %{url_effective}\n" "$2"; }
get help_home.html https://gfl2.help/en/home & get help_chars.html https://gfl2.help/en/characters & get help_map.xml https://gfl2.help/sitemap.xml & get rhi.html https://rhikaku.net/girls-frontline-2/ & get pryd.html https://www.prydwen.gg/gfl2-exilium/ & get sig.html https://signalfrontline.gg/gfl2/ & get kon.xml https://thekonnetwork.com/post-sitemap.xml &
get iop.json 'https://iopwiki.com/api.php?action=query&prop=revisions&rvprop=timestamp&titles=Cecilia%7CLewis%7CLoreley%7CVector%7CQiongjiu&format=json' &
wait
