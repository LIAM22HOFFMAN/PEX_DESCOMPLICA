# Raízes & Ervas – Sistema de Gestão (protótipo)

Protótipo navegável de um sistema de gestão de **caixa, estoque e vendas** para uma loja de raízes e ervas.

## Como abrir
1. Abra a pasta no VS Code (`Arquivo > Abrir Pasta`).
2. Dê dois cliques em `index.html` ou use a extensão **Live Server** (botão "Go Live").
3. Não precisa instalar nada. Funciona offline (as fontes do Google caem para fontes do sistema se não houver internet).

## Estrutura
```
index.html      estrutura das telas
css/style.css   visual (cores, layout, modo claro/escuro)
js/app.js       lógica: vendas, troco, caixa, estoque, relatórios
docs/           relatório PEX em PDF
```

## Funcionalidades
- **Vendas:** busca de produto pelo nome, forma de pagamento e cálculo automático do troco.
- **Caixa:** entradas, saídas, dinheiro na gaveta e saldo do dia.
- **Estoque:** controle, reposição, cadastro e alerta de estoque baixo.
- **Relatórios:** 6 relatórios em cartões clicáveis (vendas, caixa, fechamento, formas de pagamento, mais vendidos, estoque).

## Observações
- Os dados são de exemplo e ficam em memória: ao recarregar a página, voltam ao estado inicial.
- O login está desativado por enquanto. Para reativar: em `index.html`, tire a classe `hidden` de `<section id="auth">`; em `js/app.js`, remova a linha `session=users[0]; enterApp();` no final; e recoloque os botões "Sair".
- A tag `viewport` do `index.html` força o modo computador (largura 1280) também no celular.
