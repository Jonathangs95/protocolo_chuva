# Protocolo Chuva | SP Interior

Dashboard operacional inspirado no padrão Claro. Login com validação no servidor, sessão assinada e cookie HttpOnly/Secure/SameSite. O código é público, mas a carga inicial é criptografada com AES-256-GCM; o Vercel entrega JSON somente após autenticação. Nenhum CSV/XLSX original ou segredo deve ser commitado. Recomenda-se repositório privado e autorização corporativa antes da utilização em produção; Vercel Hobby é para uso pessoal não comercial.

## Vercel
Projeto `protocolo-chuva`, branch `main`. Variáveis de ambiente `PC_USER`, `PC_PASSWORD`, `PC_SESSION_SECRET`, `PC_DATA_KEY` (hexadecimal de 64 caracteres). Após mudar variáveis, faça redeploy. Não compartilhe senhas ou chaves. Sessão de oito horas; login compartilhado, sem gestão individual de usuários. Para produção, use SSO corporativo, controle de tentativas distribuído e política de acesso apropriada.

## Atualizar carga
Em uma cópia local do repositório, configure `PC_DATA_KEY` no ambiente, sem incluí-la no Git. Instale `pip install -r scripts/requirements.txt`. Execute:

```powershell
python scripts/atualizar_carga.py --clima "C:/caminho/BASE_CLIMA_TRATADA.xlsx" --comercial "C:/caminho/BASE_TRATADA_12_2026.csv" --rota "C:/caminho/BASE_BACKLOG_TRATADA_12_2026.csv"
git add data/carga.enc
git commit -m "Atualiza carga protegida"
git push origin main
```

Para vários meses, informe múltiplos arquivos após cada opção, sem repetir o mesmo mês. O script valida chaves e não altera as fontes. A carga inicial contém 8.715 registros climáticos, 425 comerciais e 336 de rota (788 casos). Datas relativas a referência climática da carga; a foto de rota de 02/12 cobre 02–05/12. Fora da cobertura, não interpretar ausência de registros como zero. Clima é estimativa do modelo e não alerta oficial. INA completo depende de cota. O mapa usa coordenadas públicas por IBGE e Leaflet/OpenStreetMap, requer internet e não representa endereços de clientes. Coordenadas: [kelvins/Municipios-Brasileiros](https://github.com/kelvins/Municipios-Brasileiros), filtradas para SP.
