let promptEvent
const mode=matchMedia('(display-mode: standalone)')
const installed=()=>document.documentElement.classList.toggle('installed',mode.matches||!!navigator.standalone)
installed()
mode.addEventListener?.('change',installed)
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault()
 promptEvent=event
})
window.addEventListener('appinstalled',()=>{
 promptEvent=null
 document.documentElement.classList.add('installed')
 document.getElementById('installHelp')?.close()
})
function instructions(){
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 const android=/Android/.test(navigator.userAgent)
 const steps=ios?['Abra o MarmitaGestor no Safari.','Toque em Compartilhar e depois em Adicionar à Tela de Início.','Se aparecer, ative Abrir como App da Web. Toque em Adicionar.']:
 android?['Abra o MarmitaGestor no Chrome.','Toque no menu ⋮ e escolha Adicionar à tela inicial.','Toque em Instalar e confirme.']:
 ['Abra este site no Chrome ou Edge.','Use o ícone de instalação na barra de endereço ou a opção de instalar aplicativo no menu do navegador.','Se já instalou, abra o MarmitaGestor na lista de aplicativos.']
 let help=document.getElementById('installHelp')
 if(!help){
  help=document.createElement('dialog')
  help.id='installHelp'
  help.setAttribute('aria-labelledby','installTitle')
  document.body.append(help)
  help.innerHTML='<div class="logo"><img src="/logo.svg" alt="">Marmita<span>Gestor</span></div><h2 id="installTitle">Instalar app</h2><ol>'+steps.map(s=>'<li>'+s+'</li>').join('')+'</ol><button class="primary wide">Entendi</button>'
  help.querySelector('button').onclick=()=>help.close()
 }
 help.showModal()
}
document.addEventListener('click',async e=>{
 if(!e.target.closest('.installApp'))return
 if(promptEvent){
  const current=promptEvent
  promptEvent=null
  try{await current.prompt();return}catch{}
 }
 instructions()
})
