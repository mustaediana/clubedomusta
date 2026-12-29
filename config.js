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
  // Fazer meu pedido: retirada pelo cardápio (o pedido abre pronto no WhatsApp). ATIVA:false esconde tudo.
  // Só recebe pedido das DE às ATE, nos dias em que a casa abre. FORA_* = o que não sai para retirada.
  RETIRADA: {ATIVA:false, DE:"17:00", ATE:"23:00", PREPARO_MIN:30,
    // EMBALAGEM é o que o cliente paga, já por unidade do prato. ITENS: nome igual ao do cardapio.json, ex. {"Batata Frita":1.5}. CATEGORIAS: valor para quem não está em ITENS, ex. {"Petiscos":2}.
    // SACOLA: VALOR de cada uma e CABEM, quantos pratos vão em uma (0 = uma só por pedido). Tudo vazio = não cobra.
    // PIX: CHAVE é o que o botão copia, MOSTRA é como aparece na tela. CHAVE vazia esconde o Pix e o pagamento fica na retirada.
    EMBALAGEM:{ITENS:{}, CATEGORIAS:{}, SACOLA:{VALOR:0, CABEM:0}}, PIX:{CHAVE:"50703590000197", MOSTRA:"50.703.590/0001-97", NOME:"Musta Bar Ltda"},
    FORA_CATEGORIAS:["Drinks instagramáveis","Drinks","Doses","Drinks de aniversário"],
    FORA_ITENS:["Embalagem (un.)","Taça Suave Galiotto","Rolha (por garrafa)","Heineken 600 ml","Corona 600 ml","Stella Pure Gold 600 ml","Stella 600 ml","Original 600 ml","Brahma 600 ml"]},
  // Cardápio do site. QUERIDINHOS: nomes iguais aos do cardapio.json, de qualquer menu, na ordem em que aparecem (vazio = os marcados com "top").
  // SUGESTAO: itens que levam o selo "Sugestão da casa".
  // ORDEM: em cada categoria, os itens que vêm primeiro; o resto segue como está. Ex.: {"Petiscos":["Frango Crocante"]}
  CARDAPIO: {
    QUERIDINHOS:["Croquete de Costela (12 un.)", "Carne de Sol (fritas ou aipim)", "Frango Crocante", "Gurjão de Peixe", "Refeição na Chapa", "Chapa de Picanha", "Picanha com Aligot do Musta", "Jessica Hemilly", "Do Lixo ao Luxo", "Aperol", "Petit Gâteau"],
    SUGESTAO:["Camarão Elite", "Carne Seca Especial do Musta", "Fire Bird", "Camila Rocha", "La Chapelle Saint-Loup"],
    ORDEM:{
      "Petiscos":["Croquete de Costela (12 un.)", "Gurjão de Peixe", "Frango Crocante", "Carne Seca Especial do Musta", "Camarão Maluco", "Quarteto Mineiro", "Filé ao Molho Gorgonzola"],
      "Comida de buteco":["Carne de Sol (fritas ou aipim)", "Torresmo Barriguinha", "Kieber (1 un.)", "Mocotó (caldo)", "Jiló Fatiado", "Caldinho de Feijão Raiz", "Fígado à Mineira", "Bife de Fígado Acebolado"],
      "Pratos":["Picanha com Aligot do Musta", "Refeição na Chapa", "Camarão Elite", "Parmegiana", "Baião de Dois", "Arroz Sertanejo"],
      "Vem chiando":["Chapa de Picanha", "Trio da Felicidade", "Chapa de Baby Beef", "Filé Mignon a 3 Queijos", "Musta Supreme"],
      "Executivos e kids":["Parmegiana Executiva de Mignon", "Parmegiana Executiva de Frango", "Kids Mignon Grelhado", "Kids Frango Grelhado", "Salada (monte a sua)"],
      "Sobremesas":["Fire Bird", "Petit Gâteau", "Brownie", "Cheesecake (fatia)"],
      "Drinks instagramáveis":["Do Lixo ao Luxo", "Mar Vermelho", "Fake Egg", "Tropicália (sem álcool)"],
      "Drinks":["Jessica Hemilly", "Aperol", "Camila Rocha", "Sex on the Beach", "Moscow Mule", "Caipivodka", "Caipirinha"],
      "Sem álcool":["Coquetel Frutas Vermelhas", "Caipilé sem álcool", "Paradise", "Soda Italiana"],
      "Vinhos":["Yoli Reserva", "La Chapelle Saint-Loup", "Famiglia Ricciadoro Primitivo", "Alterra Reserva Especial", "Sin Rodeo", "Torre de l'Ile", "Prophecia Vinho Verde Branco"],
      "Bar da Fila":["Coxinha à lá Musta (3 un.)", "Camaralho", "Picanha com Crosta de Alho", "Camarão à Portuguesa", "Baby Beef com Crosta de Gorgonzola", "Baby Musta", "Azeitona Surpresa"]}},
  // Fila do portão: depois de quantos minutos casal ou pessoa sozinha também pega mesa de 4 (0 = sempre, pela ordem de chegada; null = nunca).
  FILA_MESA_MAIOR_MIN: 0,
  // Convite do Clube na tela de espera da fila (fila.html). Desligado até o Clube começar; para religar, true.
  CLUBE_NA_FILA: false,
  // Karaokê a mais, além da quinta: mês -> dias da semana (0 = domingo). Dezembro: terça também, todo ano.
  KARAOKE_EXTRA: {12:[2]},
  DIAS_ESPECIAIS: {"2026-12-24":false,"2026-12-25":false,"2026-12-27":true,"2026-12-28":true,"2026-12-31":false,"2027-01-01":false,"2027-01-02":false,"2027-03-26":false}
};
