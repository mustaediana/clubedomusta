// Preencher depois de criar o projeto no Supabase (Project Settings > API)
window.MUSTA = {
  SUPABASE_URL: "https://iopcslgyrfuuzkpakiwf.supabase.co",
  SUPABASE_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlvcGNzbGd5cmZ1dXprcGFraXdmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4MTMxNDIsImV4cCI6MjExMzM4OTE0Mn0.KwpBoXwsDwnm8NS02DPfEDFwPn_MWI16x3ozZLILq4w",          // chave "anon public" (pode ficar no site)
  ENDERECO: "Av. Guerino Giubert, 32, Colina, Linhares/ES",
  INSTAGRAM: "musta_ofiicial",
  WHATSAPP: "27999630554",            // número do Musta com DDD, só números
  // Dias fora do normal (escala de fim de ano). true = abre; false = fechado.
  // O banco (tabela dias_especiais) também tem esses dias; isto garante o calendário mesmo se o banco demorar.
  // Mesas de 2 lugares (as outras têm 4). Quando o banco tiver a tabela "mesas", vale o que estiver lá (painel > Ajustes).
  MESAS_2: [13,16,19,22,25,28],
  MESAS_6: [30,33,37,41],
  // Mesas que não entram na reserva pelo site.
  MESAS_FORA: [],
  // Grupo de 5 a 12 pessoas: só deixa juntar mesas vizinhas (calçada e fundo: lado a lado; meio e frente: uma atrás da outra).
  JUNTAR_LADO: true,
  PEQUENAS_EM_COLUNA: false,
  PEQUENA_COM_4: true,
  // Pedir para retirar pelo cardápio (o pedido abre pronto no WhatsApp). ATIVA:false esconde tudo.
  // Só recebe pedido das DE às ATE, nos dias em que a casa abre. FORA_* = o que não sai para retirada.
  RETIRADA: {ATIVA:true, DE:"17:00", ATE:"23:00", PREPARO_MIN:30,
    FORA_CATEGORIAS:["Drinks instagramáveis","Drinks","Doses","Drinks de aniversário"],
    FORA_ITENS:["Embalagem (un.)","Taça Suave Galiotto","Rolha (por garrafa)","Heineken 600 ml","Corona 600 ml","Stella Pure Gold 600 ml","Stella 600 ml","Original 600 ml","Brahma 600 ml"]},
  // Cardápio do site. QUERIDINHOS: nomes iguais aos do cardapio.json, de qualquer menu, na ordem em que aparecem (vazio = os marcados com "top").
  // ORDEM: em cada categoria, os itens que vêm primeiro; o resto segue como está. Ex.: {"Petiscos":["Frango Crocante"]}
  CARDAPIO: {QUERIDINHOS:[], ORDEM:{}},
  // Fila do portão: depois de quantos minutos casal ou pessoa sozinha também pega mesa de 4 (0 = sempre, pela ordem de chegada; null = nunca).
  FILA_MESA_MAIOR_MIN: 0,
  // Karaokê a mais, além da quinta: mês -> dias da semana (0 = domingo). Dezembro: terça também, todo ano.
  KARAOKE_EXTRA: {12:[2]},
  DIAS_ESPECIAIS: {"2026-12-24":false,"2026-12-25":false,"2026-12-27":true,"2026-12-28":true,"2026-12-31":false,"2027-01-01":false,"2027-01-02":false,"2027-03-26":false}
};
