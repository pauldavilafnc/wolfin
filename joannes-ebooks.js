/* Joannes — biblioteca "Aprender" (v7.72). Textos próprios, escritos para este app. Conferidos em dezembro de 2026.
   Marcação de cada capítulo (uma por linha): "# " subtítulo · "- " lista · "1. " passo · "! " destaque · "> " exemplo · o resto é parágrafo.
   go: botão no fim do livro que leva a uma tela do app [tela, texto]. */
(function(){
const F={
 hab:['Tempo para formar um hábito (Singh e outros, 2024)','https://pubmed.ncbi.nlm.nih.gov/39685110/'],
 fmri:['O cérebro na hora da compra (Knutson e outros, 2007)','https://pubmed.ncbi.nlm.nih.gov/17196537/'],
 cart:['Cartão de crédito e recompensa no cérebro (2021)','https://pmc.ncbi.nlm.nih.gov/articles/PMC7892835'],
 nudge:['Decisões automáticas ajudam mais (revisão de estudos)','https://pmc.ncbi.nlm.nih.gov/articles/PMC7946162'],
 plano:['Planos do tipo "se… então…" (revisão de estudos)','https://pmc.ncbi.nlm.nih.gov/articles/PMC8149892'],
 sup:['Lei do Superendividamento explicada (Ailos)','https://blog.ailos.coop.br/educacao-financeira/superendividamento'],
 rot:['Limite de juros do cartão (Freitas Lins)','https://blog.flinsadvogados.com.br/renegociar-divida-com-banco/'],
 selic:['Selic em 13,75% (Suno, dez/2026)','https://www.suno.com.br/noticias/copom-mantem-selic-dezembro-2026/'],
 res:['Onde deixar a reserva (Valor Final)','https://valorfinal.com.br/guia/reserva-de-emergencia-onde-deixar'],
 lei:['Imposto novo de LCI e LCA (Genial, dez/2026)','https://analisa.genialinvestimentos.com.br/macro-strategy/analises/Agora-e-lei-Fim-da-isencao-de-IR-o-que-muda-para-os-investimentos/'],
 crip:['Regras de cripto no Brasil (Mundo dos Bancos)','https://mundodosbancos.com/posts/criptoativos/'],
 cimp:['Imposto de cripto (Meu IR)','https://blog.meuir.com.br/como-declarar-investimentos-imposto-de-renda/']
};
window.JEBOOKS=[
{id:'fundo',g:'vida',t:'Saindo do fundo do poço',s:'Para quem está com dívida, nome sujo e sem saber por onde começar.',cor:['#7c2d12','#ea580c'],ic:'subir',go:['div','Anotar minhas dívidas'],f:['sup','rot'],c:[
['Respira: isso tem saída',`Se você está evitando abrir o aplicativo do banco, você não é preguiçoso nem burro. Dívida dá medo, e quando a gente tem medo, foge.
O problema é que fugir deixa a dívida crescer. Então o primeiro passo não é pagar. É olhar.
! Hoje você não precisa resolver nada. Só precisa saber o tamanho do problema.
# Antes de qualquer dívida, o básico
Se o dinheiro não dá para tudo, a ordem é esta:
1. Comida e remédio.
2. Aluguel, luz, água e gás.
3. Transporte para trabalhar.
4. Só depois: cartão, empréstimo e carnê.
Deixar de comer para pagar cartão não é responsabilidade. É piorar o buraco.
# Se a cabeça não estiver aguentando
Dívida pesa no sono, no casamento e na saúde. Conte para alguém de confiança. Se estiver difícil demais, o CVV atende de graça, 24 horas, no telefone 188.`],
['Coloque tudo no papel',`Pegue 20 minutos e faça uma lista. Pode ser aqui no Joannes, na tela Dívidas. Para cada uma, anote:
- Para quem você deve.
- Quanto deve hoje.
- Quanto paga de juros por mês, se souber.
- Se está atrasada ou em dia.
# Não sabe tudo o que deve?
O Registrato, do Banco Central, mostra de graça os empréstimos no seu nome. Entre com a sua conta gov.br. Sites de proteção ao crédito, como Serasa e SPC, mostram o que está negativado.
> A Joana achava que devia uns R$ 10 mil. Quando somou, eram R$ 6.800. O medo era maior que a conta.
! O número real, mesmo feio, assusta menos do que o número imaginado.`],
['Qual dívida pagar primeiro',`Nem toda dívida é igual. Algumas crescem muito rápido.
# As mais perigosas
- Cartão no rotativo (quando você paga só uma parte da fatura).
- Cheque especial.
- Empréstimo de aplicativo e agiota.
> R$ 1.000 a 8% ao mês, sem pagar nada, viram cerca de R$ 2.500 em um ano.
No cartão, a lei brasileira põe um limite: os juros e encargos do rotativo não podem passar do valor da dívida original. Se você devia R$ 1.000, o total não pode ir além de R$ 2.000.
# Dois jeitos de atacar
1. Pela mais cara: pague o mínimo de todas e jogue o que sobrar na de maior juro. É o jeito mais barato.
2. Pela menor: acabe primeiro com a menorzinha. Custa um pouco mais, mas dá ânimo.
O melhor é aquele que você consegue manter.
# Atenção
Dívida com garantia, como carro ou casa financiada, pode levar à perda do bem. Pensão alimentícia também é urgente. Essas não podem ficar para o fim.`],
['Negociar sem cair em outra cilada',`Empresa prefere receber menos do que não receber nada. Por isso, negociar funciona.
# Antes de ligar
1. Veja quanto cabe por mês, de verdade, depois do básico.
2. Peça desconto à vista e também o valor parcelado.
3. Pergunte o total final, não só a parcela.
4. Só aceite por escrito, e guarde o comprovante.
! Parcela pequena por muito tempo costuma sair cara. Olhe sempre o total.
# Trocar dívida cara por barata
Às vezes vale pegar um empréstimo com juro menor para quitar o cartão. Só faz sentido se você parar de usar o cartão enquanto paga.
# Quando nada cabe
Existe a Lei do Superendividamento. Com ela, dá para juntar as dívidas de consumo em um plano de até 5 anos. Hoje a regra protege pelo menos R$ 600 por mês da sua renda para o básico. O Procon e a Defensoria Pública orientam de graça.
# Golpe do "limpa nome"
Ninguém honesto cobra adiantado para tirar seu nome do Serasa. Pagou taxa antes? É golpe. Confira o boleto e fale só pelo canal oficial da empresa.`],
['Seu plano dos próximos 30 dias',`Não tente mudar tudo de uma vez. Uma coisa por semana.
1. Semana 1: anote todas as dívidas.
2. Semana 2: anote tudo o que entra e tudo o que sai.
3. Semana 3: corte um gasto e ligue para negociar uma dívida.
4. Semana 4: pague a primeira parcela do acordo e comemore de graça.
# Para não voltar ao poço
- Tire o cartão dos aplicativos e das lojas online.
- Guarde qualquer valor, nem que sejam R$ 10. É ele que evita o próximo empréstimo.
- Se escorregar um mês, volte no seguinte. Um erro não apaga o caminho.
! Você não vai sair do buraco em um dia. Mas pode parar de cavar hoje.`]]},

{id:'aperto',g:'vida',t:'O salário acaba antes do mês',s:'Para quem trabalha, recebe e não vê o dinheiro.',cor:['#1e3a8a','#3b82f6'],ic:'cal',go:['des','Anotar meus gastos'],f:['nudge'],c:[
['Para onde vai o seu dinheiro',`Quase todo mundo erra quando tenta adivinhar quanto gasta. A gente lembra do aluguel e esquece do lanche, da corrida de aplicativo e da assinatura.
# O exercício dos 7 dias
Durante uma semana, anote tudo. Tudo mesmo, até o café. Não corte nada ainda. Só anote.
No fim, separe em três montes:
- Preciso: moradia, comida, remédio, transporte.
- Quero: lazer, roupa, delivery.
- Nem lembrava: o que você gastou e não fez diferença.
! Comece cortando do terceiro monte. É o que menos dói.`],
['Um plano simples para o salário',`Você talvez já tenha ouvido falar em 50-30-20: metade para o necessário, 30% para o que você quer e 20% para guardar ou pagar dívida.
É uma boa ideia, mas para quem ganha pouco o necessário passa fácil de 50%. Tudo bem. Use como direção, não como prova.
> Salário de R$ 1.900: R$ 1.500 de contas e comida, R$ 300 para viver e R$ 100 para guardar. Já é um plano.
# A ordem importa
1. Caiu o salário: separe primeiro o que vai guardar.
2. Pague as contas fixas.
3. Divida o que sobrou por 4 semanas. Esse é o limite da semana.
Quando guardar fica para o fim do mês, quase nunca sobra. Estudos mostram que o que é automático funciona melhor do que o que depende de vontade.`],
['Cortar sem sofrer',`Cortar tudo de uma vez é igual a dieta maluca: dura uma semana.
# Onde costuma ter dinheiro escondido
- Assinaturas que você não usa.
- Tarifa de conta no banco. Existem contas sem tarifa.
- Plano de celular maior do que o necessário.
- Delivery por cansaço. Deixar comida pronta no congelador ajuda mais do que força de vontade.
- Mercado com fome e sem lista.
> R$ 15 por dia de lanche, em 22 dias de trabalho, dão R$ 330 por mês. Levar de casa em metade dos dias devolve R$ 165.
# Mantenha um prazer
Escolha uma coisa que você ama e não corte. Um plano sem alegria não dura.`],
['Cartão de crédito sem armadilha',`O cartão não é dinheiro a mais. É o seu salário do mês que vem, gasto hoje.
# Quatro regras simples
1. Pague sempre a fatura inteira. Se não der, negocie antes de vencer.
2. Baixe o limite no aplicativo para um valor que você consegue pagar.
3. Some as parcelas. "Só R$ 50" cinco vezes são R$ 250 por mês.
4. Tenha no máximo dois cartões.
! Pagar o mínimo da fatura é o começo da maioria dos buracos.
# Antes de parcelar, pergunte
Se fosse à vista, eu compraria? Se a resposta é não, a parcela só está escondendo o preço.`]]},

{id:'bico',g:'vida',t:'Renda que muda todo mês',s:'Para autônomo, MEI, motorista, freelancer e quem vive de bico.',cor:['#065f46','#10b981'],ic:'onda',go:['rec','Anotar minhas receitas'],f:['res'],c:[
['Descubra o seu mês ruim',`Quem tem renda que varia não deve planejar pela média, nem pelo mês bom. Deve planejar pelo mês ruim.
1. Anote quanto entrou em cada um dos últimos 6 meses.
2. Olhe o menor valor.
3. Tente fazer as contas fixas caberem nele.
> Entraram R$ 3.200, R$ 1.800, R$ 2.600, R$ 2.100, R$ 3.500 e R$ 1.900. Seu número é R$ 1.800, não R$ 2.500.
! Mês bom serve para proteger o mês ruim. Não para aumentar as contas fixas.`],
['Pague um salário para você',`Misturar o dinheiro do trabalho com o de casa é o erro mais comum de quem trabalha por conta própria.
# Separe em duas contas
- Conta do trabalho: recebe tudo e paga material, gasolina e taxa.
- Conta sua: recebe um valor fixo por mês, o seu salário.
Pode ser outra conta digital grátis. O que sobrar na conta do trabalho vira colchão para o mês fraco.
# Antes de chamar de lucro
Tire os custos. Quem dirige por aplicativo precisa contar gasolina, manutenção, pneu e a parcela do carro.
> Faturou R$ 4.000 e gastou R$ 1.700 para trabalhar. Você ganhou R$ 2.300.`],
['Imposto, INSS e direitos',`Trabalhar por conta não é trabalhar sem proteção.
# MEI
O MEI paga uma guia por mês (o DAS) e com isso contribui para o INSS. Isso pode dar direito a benefícios como auxílio-doença, salário-maternidade e aposentadoria, desde que você cumpra o tempo mínimo de cada um.
Atrasar a guia pode fazer você perder a proteção bem na hora em que precisa.
# Cuidados
- Coloque o DAS como despesa fixa no Joannes, com lembrete.
- Todo ano existe uma declaração do MEI. Ela é grátis, no site oficial do governo.
- O valor da guia e o limite de faturamento podem mudar a cada ano. Confira no Portal do Empreendedor.
! Site que cobra para abrir MEI não é o do governo. Abrir é de graça.`],
['Um colchão maior',`Quem tem salário fixo costuma guardar de 3 a 6 meses de gastos. Para quem tem renda variável, o comum é mirar mais alto, de 6 a 12 meses.
Parece impossível? Não olhe para o topo da escada. Olhe para o primeiro degrau.
1. Primeiro alvo: R$ 500.
2. Depois: um mês das contas básicas.
3. Depois: três meses.
# Regra do mês bom
Entrou mais que o normal? Guarde metade do que passou. A outra metade é sua, sem culpa.
> Seu salário é R$ 1.800 e entraram R$ 2.800. Passou R$ 1.000: guarde R$ 500.`]]},

{id:'sobrou',g:'vida',t:'Sobrou um dinheirinho. E agora?',s:'Para quem saiu do aperto e quer montar a primeira reserva.',cor:['#5b21b6','#a78bfa'],ic:'cofre',go:['cx','Criar minha caixinha'],f:['res','selic'],c:[
['Por que guardar antes de investir',`Reserva de emergência é o dinheiro do azar: geladeira que queima, dente que dói, demissão.
Sem reserva, qualquer azar vira dívida. Com reserva, vira só um dia ruim.
! Reserva não é para ficar rico. É para dormir em paz.
# Tem dívida cara?
Se você paga juros de cartão ou cheque especial, junte um valor pequeno, como R$ 500, e use o resto para pagar a dívida. Nenhum investimento seguro rende mais do que esses juros cobram.`],
['Quanto guardar',`A conta é simples: some só o que você precisa para viver um mês. Aluguel, comida, luz, transporte e remédio. Sem lazer.
- Emprego fixo: 3 a 6 meses.
- Autônomo ou renda que varia: 6 a 12 meses.
> Se o básico custa R$ 1.500, três meses são R$ 4.500.
Guardando R$ 150 por mês, dá uns 2 anos e meio. Parece muito, mas com R$ 500 guardados você já resolve boa parte dos sustos.`],
['Onde deixar esse dinheiro',`Reserva precisa de duas coisas: ser segura e sair rápido. Ganhar muito fica para depois.
# Opções comuns
- Tesouro Selic ou Tesouro Reserva: você empresta para o governo. O Reserva aceita a partir de R$ 1.
- CDB com liquidez diária: você empresta para um banco e tira quando quiser. Procure os que pagam perto de 100% do CDI.
- Poupança: simples e segura, mas rende menos.
> Com os juros de dezembro de 2026, R$ 1.000 em um ano rendem perto de R$ 78 na poupança e perto de R$ 110 em uma opção que paga 100% do CDI, já sem o imposto. São contas aproximadas e mudam com o tempo.
# E se o banco quebrar?
CDB e poupança têm o FGC, um fundo que devolve até R$ 250 mil por pessoa em cada banco. O Tesouro é garantido pelo próprio governo.
! Dinheiro parado na conta corrente, sem render, perde valor todo mês.`],
['Faça acontecer sozinho',`Quem espera sobrar não guarda. Quem programa, guarda.
1. Escolha um valor que não assuste. Pode ser R$ 30.
2. Programe a transferência para o dia do pagamento.
3. Deixe a reserva em um lugar separado do dinheiro do dia a dia.
4. A cada 3 meses, aumente um pouco.
# Só mexa se for as três coisas
- É urgente?
- É necessário?
- Não dava para prever?
Promoção não é emergência. IPVA também não: ele vem todo ano, então merece uma caixinha só dele.`]]},

{id:'cerebro',g:'mente',t:'Por que a gente gasta',s:'O que acontece no seu cérebro na hora da compra.',cor:['#831843','#ec4899'],ic:'mente',go:['des','Ver meus gastos'],f:['fmri','cart'],c:[
['Não é só falta de força de vontade',`Em 2007, cientistas olharam o cérebro de pessoas enquanto elas decidiam se compravam ou não.
Quando a pessoa via um produto de que gostava, acendia uma área ligada à recompensa. Quando via um preço alto demais, acendia outra, ligada a sensações ruins.
Ou seja: comprar é uma briga entre a vontade e o incômodo de pagar.
! As lojas sabem disso. Elas aumentam a vontade e escondem o incômodo.
# O que isso quer dizer para você
Você não precisa ter mais força de vontade que todo mundo. Precisa trazer o incômodo de volta.
Um aviso honesto: o cérebro é complicado. Estudos assim mostram tendências, não são uma receita que vale igual para todo mundo.`],
['O truque do cartão e do 1 clique',`Pagar com nota dói um pouco: você vê o dinheiro ir embora. No cartão ou no 1 clique, quase não se sente.
Um estudo de 2021 comparou compras de verdade com cartão e com dinheiro. No cartão, a área de recompensa reagia forte e pouco ligava para o preço.
# Como usar isso a seu favor
- Apague o cartão salvo nos sites e aplicativos.
- Ligue o aviso de compra no celular.
- Para o lazer, use um valor separado. Acabou, acabou.
> Digitar os 16 números do cartão leva um minuto. Muita vontade passa nesse minuto.`],
['Hoje vale mais que amanhã',`Se eu oferecer R$ 100 hoje ou R$ 110 no mês que vem, muita gente pega os R$ 100. O cérebro dá mais valor ao que está perto.
É por isso que o tênis de hoje ganha da viagem de dezembro.
# Traga o futuro para perto
- Dê nome ao dinheiro guardado: "Viagem para o Rio", e não "poupança".
- Coloque uma foto da meta.
- Divida o alvo grande em partes. Bater 25% já é uma vitória que dá para sentir.
! Meta com nome e rosto é mais difícil de gastar.`],
['A regra das 24 horas',`Compra por impulso nasce de emoção: tédio, tristeza, raiva ou festa.
# Faça assim
1. Quis comprar algo fora do plano? Anote o nome e o preço.
2. Espere 24 horas. Se for caro, espere 7 dias.
3. Ainda quer e cabe no mês? Compre sem culpa.
# Descubra o seu gatilho
Na próxima compra por impulso, anote o que você sentia. Depois de algumas, aparece um padrão.
- Compra quando está cansado? Não abra loja à noite.
- Compra quando está triste? Combine de ligar para alguém antes.
- Compra por causa de promoção? Saia dos grupos e apague os avisos.
Se você compra sem conseguir parar e isso machuca sua vida, vale conversar com um psicólogo. Tem tratamento.`]]},

{id:'habito',g:'mente',t:'Hábitos que ficam',s:'Como cuidar do dinheiro sem depender de motivação.',cor:['#134e4a','#2dd4bf'],ic:'ciclo',go:['nt','Criar um lembrete'],f:['hab','plano','nudge'],c:[
['A mentira dos 21 dias',`Você já ouviu que um hábito leva 21 dias para se formar. Não é bem assim.
Uma revisão de 2024 juntou estudos com mais de 2.600 pessoas. O tempo mais comum ficou perto de dois meses, mas variou de 4 dias até quase um ano.
Esses estudos eram sobre saúde, como beber água e se exercitar. Com dinheiro a ideia é parecida, mas o tempo pode ser outro.
! Se em três semanas ainda não ficou fácil, você não falhou. Está no meio do caminho.`],
['Comece ridiculamente pequeno',`Hábito gruda pela repetição, não pelo tamanho.
> Em vez de "vou controlar todo o meu dinheiro", use "vou anotar um gasto por dia".
# Grude em algo que você já faz
Um bom formato é: se acontecer isso, então faço aquilo. Vários estudos mostram que esse tipo de plano ajuda a cumprir metas.
- Se eu sentar para tomar café, então anoto os gastos de ontem.
- Se cair o salário, então separo R$ 50 na hora.
- Se for domingo à noite, então olho as contas da semana.
Escreva o seu agora. Um só.`],
['Deixe o certo fácil e o errado difícil',`Você não precisa ser forte o dia inteiro. Basta arrumar o ambiente uma vez.
# Deixe fácil
- Coloque o Joannes na tela inicial do celular.
- Programe a transferência para guardar.
- Coloque as contas fixas em débito automático, se o saldo for garantido.
# Deixe difícil
- Apague os aplicativos de loja.
- Tire o cartão salvo.
- Deixe o cartão em casa quando for só passear.
! Cada passo a mais entre você e a compra é uma chance de desistir.`],
['Falhou? Não zere',`Todo mundo esquece um dia. O que derruba não é a primeira falha, é pensar "já estraguei tudo mesmo".
# Regra de ouro
Nunca falhe duas vezes seguidas. Esqueceu hoje? Amanhã anote só uma coisa.
# Sua revisão de 10 minutos
Uma vez por semana, no mesmo dia, responda:
1. O que entrou e o que saiu?
2. Tem conta vencendo?
3. Qual gasto valeu a pena? E qual não valeu?
4. O que vou fazer diferente na próxima semana?
Só isso. Dez minutos por semana valem mais do que um domingo inteiro uma vez por ano.`]]},

{id:'eco',g:'invest',t:'Economia sem enrolação',s:'Inflação, Selic, CDI e dólar em português claro.',cor:['#1e293b','#64748b'],ic:'mundo',go:['rel','Ver meus relatórios'],f:['selic','lei'],c:[
['Inflação: o dinheiro que encolhe',`Inflação é o aumento geral dos preços. O dinheiro continua o mesmo, mas compra menos.
> Uma compra de R$ 100, com preços subindo 5% ao ano, custa cerca de R$ 163 depois de 10 anos.
No Brasil, o índice mais usado é o IPCA. No fim de 2026, o mercado esperava uma inflação perto de 5% no ano.
# Na sua vida
- Dinheiro parado perde valor.
- Um aumento de salário menor que a inflação é, na prática, uma redução.
- Investimento bom é o que rende mais que a inflação.`],
['Selic: o preço do dinheiro',`A Selic é a taxa básica de juros do Brasil. Quem decide é o Copom, um grupo do Banco Central que se reúne de tempos em tempos.
Em dezembro de 2026, ela estava em 13,75% ao ano.
# Quando a Selic sobe
- Empréstimo e financiamento ficam mais caros.
- Investimento de renda fixa rende mais.
- As pessoas compram menos, e os preços tendem a subir mais devagar.
# Quando ela cai
Acontece o contrário: crédito mais barato e renda fixa rendendo menos.
! Selic alta é ruim para quem deve e boa para quem guarda. Mais um motivo para trocar de lado.`],
['CDI, IPCA e outras siglas',`Não precisa decorar. Volte aqui quando precisar.
- CDI: taxa que anda grudada na Selic. "100% do CDI" quer dizer render quase igual à Selic.
- IPCA: a inflação oficial.
- PIB: tudo o que o país produz. Subiu? A economia cresceu.
- FGC: fundo que protege até R$ 250 mil por pessoa em cada banco.
- Liquidez: a rapidez para transformar o investimento em dinheiro na mão.
- Rentabilidade: quanto rendeu.
- Ao mês e ao ano: 1% ao mês não é 12% ao ano. São 12,68%, por causa dos juros sobre juros.`],
['Por que o dólar mexe no seu pão',`Trigo, gasolina, remédio e celular dependem de coisas compradas em dólar. Quando ele sobe, esses preços costumam subir depois.
# E as notícias assustadoras?
Todo dia tem uma crise na televisão. Na maioria das vezes, você não precisa fazer nada.
O que você controla:
- Quanto gasta.
- Quanto deve.
- Quanto guarda.
- Quanto estuda e quanto cobra pelo seu trabalho.
! Entender economia serve para decidir com calma. Não para adivinhar o futuro. Ninguém adivinha.`]]},

{id:'inv1',g:'invest',t:'Meu primeiro investimento',s:'Renda fixa para quem nunca investiu nada.',cor:['#14532d','#84cc16'],ic:'broto',go:['cx','Criar uma meta'],f:['res','lei','selic'],c:[
['Investir é emprestar ou ser sócio',`Quase todo investimento é uma destas duas coisas:
- Renda fixa: você empresta dinheiro e recebe juros. A regra é combinada antes.
- Renda variável: você vira sócio de alguma coisa. Pode ganhar mais e pode perder.
Quem está começando costuma começar pela renda fixa.
# Você está pronto se
1. Não tem dívida cara.
2. Suas contas estão em dia.
3. Já começou a sua reserva.
Falta algum? Volte um passo. Não é atraso, é ordem certa.
! Este livro ensina como funciona. Ele não diz onde você deve colocar o seu dinheiro.`],
['Os nomes que você vai ver',`# Tesouro Direto
Você empresta para o governo.
- Tesouro Selic e Tesouro Reserva: acompanham a Selic. Servem para a reserva.
- Tesouro Prefixado: a taxa é combinada na compra.
- Tesouro IPCA+: rende a inflação mais uma taxa. Bom para prazos longos.
Cuidado: no Prefixado e no IPCA+, vender antes do prazo pode dar prejuízo.
# CDB
Você empresta para um banco. Tem FGC até R$ 250 mil por pessoa em cada banco. Veja sempre se dá para tirar quando quiser.
# LCI e LCA
Parecidos com o CDB, ligados a imóveis e ao campo. Costumam prender o dinheiro por alguns meses.`],
['O imposto, sem susto',`Em CDB e Tesouro, o imposto é só sobre o que rendeu, e é descontado sozinho. Quanto mais tempo, menor:
- Até 6 meses: 22,5%.
- De 6 meses a 1 ano: 20%.
- De 1 a 2 anos: 17,5%.
- Mais de 2 anos: 15%.
Se tirar antes de 30 dias, existe também o IOF, que come parte do ganho.
> Rendeu R$ 100 em 8 meses: 20% de imposto. Você fica com R$ 80 de ganho.
# Novidade de 2027
LCI e LCA não pagavam imposto. Os títulos novos, emitidos a partir de 1º de janeiro de 2027, passam a pagar 5% sobre o rendimento. Os que já existiam antes continuam sem imposto.
Poupança continua sem imposto para pessoa comum.`],
['O tempo trabalha para você',`Juros sobre juros é ganhar em cima do que você já ganhou.
> Guardando R$ 50 por mês, com ganho de 0,8% ao mês, você junta cerca de R$ 3.830 em 5 anos. Do seu bolso saíram R$ 3.000. É só um exemplo: a taxa muda.
# Passo a passo
1. Abra conta em um banco ou corretora conhecidos. Muitos não cobram nada.
2. Comece com pouco, só para aprender.
3. Leia três coisas antes: quanto rende, quando posso tirar e quem garante.
4. Programe um valor por mês.
# Sinais de alerta
- "Ganho garantido" muito acima dos outros.
- Pressa: "é só até hoje".
- Pedido de Pix para a conta de uma pessoa.
! Quem promete lucro alto, rápido e sem risco está mentindo.`]]},

{id:'acoes',g:'invest',t:'Ações e fundos sem mistério',s:'O que é ser sócio de empresas e imóveis, e quais são os riscos.',cor:['#7f1d1d','#f87171'],ic:'barras',go:['cx','Criar uma meta'],f:['lei'],c:[
['O que é uma ação',`Ação é um pedacinho de uma empresa. Quem compra vira sócio, bem pequeno.
Você pode ganhar de dois jeitos:
- A ação sobe e você vende mais caro.
- A empresa divide parte do lucro com os sócios. São os dividendos.
E pode perder: se a empresa vai mal, a ação cai. Pode cair pela metade ou mais. Aqui não existe FGC.
! Só coloque em ações dinheiro de que você não vai precisar nos próximos 5 anos.`],
['Fundos: comprar em grupo',`Fundo é uma vaquinha. Muita gente junta dinheiro e um profissional investe.
- Fundo de ações: compra várias empresas.
- ETF: fundo que copia uma lista, como as maiores empresas da bolsa. Costuma ter taxa baixa.
- Fundo imobiliário (FII): investe em imóveis ou em títulos ligados a eles. Muitos distribuem dinheiro todo mês, mas o valor muda e a cota também cai.
# Olhe a taxa
O fundo cobra taxa de administração. Parece pouco, mas todo ano ela morde.
> 2% ao ano sobre R$ 10.000 são R$ 200 por ano, ganhando ou perdendo.`],
['Os erros de quem começa',`1. Comprar porque subiu. Quando todo mundo comenta, muitas vezes já ficou caro.
2. Vender no susto. Queda faz parte.
3. Colocar tudo em uma empresa só.
4. Seguir dica de grupo ou influenciador. Ele pode estar vendendo o que manda você comprar.
5. Fazer day trade para pagar contas. Comprar e vender no mesmo dia é muito arriscado, e a maioria das pessoas perde dinheiro.
# Por que a queda dói tanto
Perder R$ 100 costuma incomodar mais do que ganhar R$ 100 alegra. Por isso tanta gente vende na pior hora.
! Decida antes o que vai fazer se cair 30%. Na hora do susto, ninguém pensa direito.`],
['Se quiser começar',`Primeiro: reserva pronta e dívida cara zerada. Depois:
1. Comece com uma parte pequena, como 5% do que você guarda.
2. Prefira algo espalhado, como um ETF, em vez de uma empresa só.
3. Compre um pouco por mês, sem tentar adivinhar a melhor hora.
4. Olhe uma vez por mês, não toda hora.
5. Aprenda as regras de imposto antes de vender. Elas mudam conforme o tipo de investimento.
A CVM é o órgão que fiscaliza esse mercado. No site dela dá para ver se uma empresa ou um profissional tem autorização.
! Não investir em ações também é uma escolha boa. Muita gente vive bem só com renda fixa.`]]},

{id:'cripto',g:'invest',t:'Criptomoedas sem ilusão',s:'O que são, quais os riscos e como fugir de golpes.',cor:['#78350f','#fbbf24'],ic:'moeda',go:['cx','Criar uma meta'],f:['crip','cimp'],c:[
['O que é isso, afinal',`Criptomoeda é um dinheiro digital que não é feito por nenhum governo. O registro de quem tem o quê fica copiado em milhares de computadores. Essa tecnologia se chama blockchain.
- Bitcoin: a primeira e mais conhecida.
- Ethereum: uma rede usada também para outros programas.
- Stablecoins: tentam valer sempre o mesmo que outra moeda, como o dólar.
- Outras milhares: muitas não valem nada ou somem.
# De onde vem o preço
De quanto as pessoas querem pagar. Não há empresa dando lucro nem aluguel por trás. Por isso o preço sobe e desce tanto.`],
['Os riscos de verdade',`- O preço pode cair mais da metade em poucos meses. Já aconteceu várias vezes.
- Não tem FGC. Se a corretora quebrar, ninguém garante o seu dinheiro.
- Mandou para o endereço errado? Não tem como desfazer.
- Perdeu a senha da carteira própria? Perdeu tudo.
! Regra de ouro: só coloque o que você pode perder inteiro sem mudar a sua vida.
# Nunca use para cripto
- Dinheiro da reserva.
- Dinheiro de conta ou aluguel.
- Empréstimo ou limite do cartão.`],
['Regras e imposto no Brasil',`Cripto não é proibida no Brasil. Desde fevereiro de 2026, as empresas que vendem ou guardam cripto seguem regras do Banco Central e precisam de autorização para funcionar.
Ter autorização não quer dizer que o preço é seguro. Quer dizer que a empresa é fiscalizada.
# Imposto
- Em corretoras no Brasil, o lucro é isento quando tudo o que você vendeu no mês soma até R$ 35 mil.
- Passou disso, há imposto sobre o lucro, a partir de 15%.
- Em plataformas de fora do país, a regra é outra, sem essa isenção.
- Mesmo sem imposto, pode ser obrigatório declarar.
As regras mudam. Antes de vender um valor alto, confira no site da Receita Federal ou com um contador.`],
['Golpes: como reconhecer',`Este é o capítulo mais importante do livro.
# É golpe quando
- Prometem lucro fixo, tipo 1% ao dia.
- Você ganha mais se chamar amigos. Isso é pirâmide.
- Um famoso aparece em vídeo recomendando. Hoje dá para falsificar rosto e voz.
- Alguém que você conheceu na internet ensina a investir.
- Para sacar, pedem mais dinheiro.
- Pedem a sua senha ou as palavras secretas da carteira.
# Caiu em um golpe com Pix?
1. Avise o seu banco na mesma hora e peça o MED, a devolução especial do Pix.
2. Faça um boletim de ocorrência.
3. Guarde conversas e comprovantes.
4. Desconfie de quem oferece "recuperar" o dinheiro cobrando taxa. É o segundo golpe.
! Quanto mais rápido avisar o banco, maior a chance de recuperar.`]]}
];
window.JEBF=F;
})();
