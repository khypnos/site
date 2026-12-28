// Rapport individuel : aucune donnée transmise par le moteur PDF.
const frMonths = ['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.']
const monthLabel = value => {
  const [year, month] = String(value || '').slice(0,7).split('-').map(Number)
  return Number.isInteger(year) && month >= 1 && month <= 12 ? `${frMonths[month-1]} ${year}` : 'Mois inconnu'
}
const clean = value => String(value ?? '').normalize('NFC').replace(/[\r\n\t]+/g,' ').replace(/[’‘]/g,"'").replace(/[–—]/g,'-').replace(/…/g,'...')
const latin = value => clean(value).replace(/[^\x20-\x7e\xa0-\xff]/g,'?')
const visibleName = student => {
  const name = clean(student?.name || '')
  if (name && !/[^\x20-\x7e\xa0-\xff]/.test(name)) return name
  return 'Nom non disponible'
}
const n = value => value === null || value === undefined ? 'N/D' : String(value)
const percentage = value => value === null || value === undefined ? 'N/D' : `${Number(value).toLocaleString('fr-FR',{maximumFractionDigits:1})} %`

export function createIadePdf(report, JsPDF, logoData) {
  if (!report?.student || !Array.isArray(report.series) || report.series.length !== 12 || !report.videos) throw new Error('Rapport incomplet')
  if (!logoData) throw new Error('Logo Khypnos indisponible : PDF non généré.')
  const doc = new JsPDF({unit:'mm',format:'a4',compress:true})
  const logo = doc.getImageProperties(logoData)
  const logoW = Math.min(40, 13.5 * logo.width / logo.height), logoH = logoW * logo.height / logo.width
  const ink=[29,48,68], muted=[86,102,115], blue=[40,103,155], pale=[240,246,250], line=[222,228,232]
  const text=(v,x,y,size=10,color=ink,style='normal')=>{doc.setFont('helvetica',style);doc.setFontSize(Math.max(9,size));doc.setTextColor(...color);doc.text(latin(v),x,y)}
  const fit=(value,width,size,style='normal')=>{doc.setFont('helvetica',style);doc.setFontSize(Math.max(9,size));let out=latin(value);while(out.length>1 && doc.getTextWidth(out)>width)out=out.slice(0,-1);return out===latin(value)?out:out.slice(0,Math.max(0,out.length-3))+'...'}
  const paragraph=(v,x,y,width,size=9,color=muted)=>{doc.setFont('helvetica','normal');doc.setFontSize(size);doc.setTextColor(...color);const lines=doc.splitTextToSize(latin(v),width);doc.text(lines,x,y);return lines.length*size*.44}
  const header=(title,subtitle)=>{doc.setFillColor(...ink);doc.rect(0,0,210,27,'F');text(title,15,13,15,[255,255,255],'bold');text(fit(subtitle,122,9),15,21,9,[226,236,244]);doc.setFillColor(255,255,255);doc.roundedRect(147,4.5,48,18,1.5,1.5,'F');doc.addImage(logoData,'PNG',151+(40-logoW)/2,6.75+(13.5-logoH)/2,logoW,logoH)}
  const card=(x,y,title,value,caption)=>{
    doc.setFillColor(...pale);doc.roundedRect(x,y,86,29,2,2,'F');
    text(title,x+4,y+6,9,muted,'bold');text(value,x+4,y+17,16,ink,'bold');text(caption,x+4,y+24,8,muted)
  }
  const current=report.series[report.series.length-1]
  const withData=report.series.filter(row=>row.events != null && Number(row.events)>0)
  const shown=withData.length ? withData : report.series.slice(-3)
  const name=visibleName(report.student), email=latin(report.student.email || 'Adresse non disponible')
  header('KHYPNOS  |  Reporting IADE', `Bilan pédagogique · ${monthLabel(report.month)}`)
  text(fit(name,180,14,'bold'),15,38,14,ink,'bold');text(fit(email,180,10),15,44,10,muted)
  text('Indicateurs enregistrés pour le mois',15,55,11,ink,'bold')
  card(15,59,'Jours actifs',n(current.days),'jours avec au moins un événement')
  card(109,59,'QCM affichés',n(current.qcm_views),'affichages, répétitions incluses')
  card(15,93,'QROC affichées',n(current.qroc_views),'non notées')
  card(109,93,'Moyenne QCM',percentage(current.qcm_average),current.qcm_scored == null ? 'aucune donnée disponible' : `${current.qcm_scored} correction(s) notée(s)`)
  text('Vidéos marquées vues : '+n(report.videos.watched)+' / '+n(report.videos.total),15,133,11,ink,'bold')
  const snapshot = report.generated_at ? new Date(report.generated_at).toLocaleString('fr-FR',{timeZone:'Europe/Paris',dateStyle:'short',timeStyle:'short'}) : 'date inconnue'
  text(`État au ${snapshot}, indépendant du mois sélectionné.`,15,139,9,muted)
  text('Évolution des QCM affichés',15,152,11,ink,'bold')
  text(withData.length ? 'Mois avec événements enregistrés · sur 12 mois' : '3 derniers mois · aucune donnée enregistrée',15,158,9,muted)
  const values=shown;const max=Math.max(1,...values.map(v=>Number(v.qcm_views)||0));const base=215, top=166, step=174/values.length, width=Math.min(25,step*.58)
  doc.setDrawColor(...line);doc.line(15,base,195,base)
  const centered=(value,x,y)=>{doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(...muted);doc.text(latin(value),x,y,{align:'center'})}
  values.forEach((v,i)=>{
    const center=18+step*(i+.5), x=center-width/2
    if(v.qcm_views == null) centered('N/D',center,base-3)
    else {const h=(Number(v.qcm_views)/max)*(base-top-6);doc.setFillColor(...blue);if(h>0)doc.roundedRect(x,base-h,width,h,1,1,'F');centered(fit(String(v.qcm_views),step-2,9),center,base-h-2)}
    const [year,mo]=v.month.slice(0,7).split('-');centered(frMonths[Number(mo)-1],center,base+5);centered(year,center,base+10)
  })
  paragraph('N/D : aucun événement de suivi enregistré pour ce mois. Les périodes antérieures à la collecte ne peuvent pas être reconstituées.',15,235,180,9)
  paragraph('Les jours et les affichages sont des observations potentiellement incomplètes, pas une preuve de présence. Moyenne QCM : moyenne des ratios de correction disponibles ; QROC exclues.',15,249,180,9)

  doc.addPage();header('KHYPNOS  |  Historique du suivi',`${name} · ${monthLabel(report.month)}`)
  text(withData.length ? 'Mois avec données · 12 derniers mois' : '3 derniers mois · aucune donnée enregistrée',15,37,12,ink,'bold')
  text('N/D = aucun événement enregistré ; 0 = aucun affichage de ce type enregistré.',15,43,8,muted)
  const xs=[15,55,82,108,133,164]; const titles=['Mois','Jours','QCM','QROC','Moy. QCM','Corrigés']
  doc.setFillColor(...pale);doc.rect(15,48,180,9,'F');titles.forEach((t,i)=>text(t,xs[i]+1,54,8,ink,'bold'))
  shown.forEach((row,i)=>{
    const y=62+i*7; if(i%2===1){doc.setFillColor(249,250,251);doc.rect(15,y-5,180,7,'F')}
    const cols=[monthLabel(row.month),n(row.days),n(row.qcm_views),n(row.qroc_views),percentage(row.qcm_average),n(row.qcm_scored)]
    cols.forEach((v,j)=>text(v,xs[j]+1,y,8,ink))
  })
  let y=69+shown.length*7
  text('Répartition du mois',15,y,11,ink,'bold');y+=7
  if(current.events == null) { text('Aucune donnée de suivi enregistrée pour ce mois.',15,y,9,muted);y+=7 }
  else { text(`Affichages : questions du jour ${n(current.daily_views)}  |  Quiz IADE ${n(current.quiz_views)}  |  domaines ${n(current.domain_views)}`,15,y,9,ink);y+=8 }
  text('Domaines : affichages enregistrés',15,y,10,ink,'bold');y+=6
  const domains=Array.isArray(report.domains)?report.domains:[]
  if(!domains.length){text(current.events == null?'Non disponible':'Aucun affichage de domaine enregistré.',15,y,9,muted);y+=7}
  for(const d of domains){
    if(y>270){doc.addPage();header('KHYPNOS  |  Domaines IADE',`${name} · ${monthLabel(report.month)}`);y=38}
    const rawLabel=latin(d.label || d.id || 'Domaine');const label=rawLabel.length>180?rawLabel.slice(0,177)+'...':rawLabel;const lines=doc.splitTextToSize(label,145);const h=Math.max(6,lines.length*4.3)
    if(y+h>278){doc.addPage();header('KHYPNOS  |  Domaines IADE',`${name} · ${monthLabel(report.month)}`);y=38}
    doc.setFontSize(9);doc.setFont('helvetica','normal');doc.setTextColor(...ink);doc.text(lines,15,y);text(n(d.views),180,y,9,ink);y+=h
  }
  const pages=doc.getNumberOfPages()
  for(let i=1;i<=pages;i++){doc.setPage(i);doc.setDrawColor(...line);doc.line(15,283,195,283);text('Confidentiel · équipe pédagogique',15,289,8,muted);text(`ID : ${report.student.id}`,91,289,9,muted);text(`${i} / ${pages}`,184,289,8,muted)}
  return doc.output('blob')
}
