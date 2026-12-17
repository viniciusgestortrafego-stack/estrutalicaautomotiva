# Design — Estrutálica Automotiva

Landing page B2B em português, com identidade grafite, branco e laranja (`#1b1919`, `#ec8a2c`), Barlow Bold nos títulos e Manrope no corpo (fontes locais). HTML/CSS/JS puros, sem build; a raiz do repositório é a raiz do site.

## Seções (7)
1. **Hero:** headline "Racks, carrinhos e bancadas de aço sob medida para a sua indústria", três destaques técnicos e formulário de orçamento.
2. **O que fazemos (`#produtos`):** carrossel coverflow com todos os produtos (arraste, setas, teclado, pontos). Cada produto mostra características técnicas e um botão "Orçar este produto" que abre o popup já com o serviço escolhido. Sem preços.
3. **Como funciona (`#processo`):** 4 etapas.
4. **Prova (`#prova`):** números (+13 anos, +3.000 m², +1.500 racks/mês, 200 m da Via Dutra) e avaliações do Google.
5. **Clientes (`#clientes`):** logos de quem a empresa atende (montadoras, autopeças e logística), em tons de cinza com cor ao passar o mouse. Os arquivos ficam em `assets/clientes/`.
6. **Perguntas frequentes (`#duvidas`):** 5 perguntas.
7. **Contatos (`#contato`):** WhatsApp, fixo, e-mail, Instagram, as duas unidades com rota e mapa.

## Carrossel
`initCoverflow` em `app.js` é um porte em JavaScript puro do componente React `CoverflowCarousel` (mesma física: rotação 44°, profundidade 0,6, perspectiva 3x, queda 0,56, fade 0,1, laço em anel). Os produtos ficam no HTML (`.cf-card` + `.cf-caption`); para adicionar um produto, inclua um par de cartão e legenda e um ponto em `.cf-dots`. Sem JavaScript, os cartões viram uma faixa rolável.

## Formulário e rastreamento
Veja o README. Eventos do GTM: `whatsapp_click`, `lead_formulario`, `disparo_lead`, `popup_aberto`, `rota_click`, `instagram_click`.
