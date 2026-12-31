set -e
declare -a S=(titre:4 accueil:4.5 accueil2:4 pain:4.5 priere:4.5 sagesse:4 lire:4 bulle:4.5 classer:4 expliquer:4.5 plusieurs:4.5 actions:4 mediter:4.5 message:5 asst:5 asst-rep:5 asst-micro:4.5 asst-transfo:4.5 asst-hist:4.5 solas:8 profil:4.5 fin:4)
rm -f liste.txt
for x in "${S[@]}"; do id=${x%%:*}; d=${x##*:}; out=v-$id.mp4
  fo=$(python3 -c "print($d-0.35)")
  ffmpeg -y -loglevel error -framerate 30 -i s-$id.jpg -vf "format=yuv420p,loop=-1:1,trim=duration=$d,fade=t=in:st=0:d=0.35:color=0xEEF1F5,fade=t=out:st=$fo:d=0.35:color=0xEEF1F5" \
    -c:v libx264 -crf 20 -preset veryfast -pix_fmt yuv420p -r 30 tmp-$id.mp4 && mv tmp-$id.mp4 $out
  echo "file '$out'" >> liste.txt; done
ffmpeg -y -loglevel error -f concat -safe 0 -i liste.txt -c copy -movflags +faststart pain-de-vie-utiliser.mp4
ffprobe -v error -show_entries format=duration -of csv=p=0 pain-de-vie-utiliser.mp4
