set -e
declare -a S=(titre:4 accueil:5 pain:5 priere:5 sagesse:4.5 bulle:5 asst:6 asst-app:5.5 asst-rep:6.5 asst-micro:5 asst-transfo:5.5 asst-pain:5.5 asst-hist:4.5 solas:10 limites:8 installer:6.5 fin:5)
rm -f liste.txt
for x in "${S[@]}"; do id=${x%%:*}; d=${x##*:}; out=v-$id.mp4
  fo=$(python3 -c "print($d-0.35)")
  ffmpeg -y -loglevel error -framerate 30 -i s-$id.jpg -vf "format=yuv420p,loop=-1:1,trim=duration=$d,fade=t=in:st=0:d=0.35:color=0xEEF1F5,fade=t=out:st=$fo:d=0.35:color=0xEEF1F5" \
    -c:v libx264 -crf 20 -preset veryfast -pix_fmt yuv420p -r 30 tmp-$id.mp4 && mv tmp-$id.mp4 $out
  echo "file '$out'" >> liste.txt; done
ffmpeg -y -loglevel error -f concat -safe 0 -i liste.txt -c copy -movflags +faststart pain-de-vie-presentation.mp4
ffprobe -v error -show_entries format=duration -of csv=p=0 pain-de-vie-presentation.mp4
