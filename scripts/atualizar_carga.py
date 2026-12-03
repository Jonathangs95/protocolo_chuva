"""Gera carga criptografada do Protocolo Chuva. Não modifica os arquivos de origem."""
import argparse, base64, gzip, json, os, re
from pathlib import Path
import pandas as pd
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

def data_iso(v):
    s=str(v).strip()
    if re.fullmatch(r'\d{8}(?:\.0)?',s): return pd.to_datetime(s.split('.')[0],format='%Y%m%d').date().isoformat()
    return pd.to_datetime(s,dayfirst=not re.match(r'^\d{4}-',s),errors='raise').date().isoformat()
def csv(path):
    for enc in ('utf-8-sig','cp1252','latin1'):
        try: return pd.read_csv(path,sep=';',encoding=enc)
        except UnicodeDecodeError: pass
    raise ValueError(f'Encoding não reconhecido: {path}')
def ibge(v): return str(v).strip().removesuffix('.0')
def num(v): return None if pd.isna(v) else float(str(v).replace(',','.'))
def txt(v): return '' if pd.isna(v) else str(v)
def build(clima,comerciais,rotas):
    c=pd.read_excel(clima); c.columns=c.columns.str.strip(); s=pd.concat([csv(p) for p in comerciais],ignore_index=True); b=pd.concat([csv(p) for p in rotas],ignore_index=True)
    m={}; cc=[]; ss=[]; bb=[]
    if c.CHAVE_CLIMA.duplicated().any(): raise ValueError('Chaves climáticas duplicadas')
    for _,r in c.iterrows():
        i=ibge(r.CHAVE_CLIMA.split('_')[0]); d=data_iso(r.DATA)
        cc.append([i,d,num(r.CHUVA),txt(r.FAIXA_CHUVA),num(r.PROB_CHUVA_MAX),num(r.PROB_CHUVA_MEDIA),num(r.PROB_CHUVA_MIN),num(r.HORAS_CHUVA),num(r.COD_CLIMA),txt(r.CONDICAO_CLIMA),txt(r.ICONE_CLIMA),num(r.SCORE_CHUVA),txt(r.DDD),txt(r.TIPO_CLIMA),num(r.get('VENTO_MAX'))])
    for _,r in s.iterrows():
        i=ibge(r.COD_MUNICIPIO); d=data_iso(r.DT); m[i]=[txt(r.NM_CIDADE).title(),txt(r.TERRITORIO) or '-']; ss.append([i,d,txt(r.NM_CANAL_VENDA_SUBGRUPO),txt(r.NM_INDICADOR_NEGOCIO),num(r.QT)])
    for _,r in b.iterrows():
        i=ibge(r.CD_IBGE); d=data_iso(r.DT); m.setdefault(i,[txt(r.NM_CIDADE).title(),txt(r.TERRITORIO) or '-']); bb.append([i,d,txt(r.NM_CANAL_VENDA_GRUPO),data_iso(r.SK_DATA),num(r.QT),txt(r.NM_PERFIL_CLIENTE)])
    if not cc or not bb: raise ValueError('Carga climática ou rota vazia')
    keys={(x[0],x[1]) for x in cc}
    for x in ss+bb:
        if tuple(x[:2]) not in keys: raise ValueError(f'Chave climática ausente: {x[:2]}')
        if x[4] is None or x[4]<0: raise ValueError(f'QT inválido: {x[:2]}')
    ref=max((data_iso(x) for x in c.DATA_ATUALIZACAO.dropna()),default=max(x[1] for x in cc if x[13]=='Realizado'))
    return {'c':cc,'s':ss,'b':bb,'m':m,'meta':{'ref':ref,'climate_updated':max(c.DATA_ATUALIZACAO.dropna().astype(str),default=''),'commercial_max':max((x[1] for x in ss),default='')}}
def encrypt(data,key):
    nonce=os.urandom(12); raw=gzip.compress(json.dumps(data,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()); return base64.b64encode(nonce+AESGCM(key).encrypt(nonce,raw,b'protocolo-chuva-v1')).decode()
def main():
    p=argparse.ArgumentParser(); p.add_argument('--clima',required=True); p.add_argument('--comercial',nargs='+',required=True); p.add_argument('--rota',nargs='+',required=True); p.add_argument('--saida',default='data/carga.enc'); a=p.parse_args()
    key=bytes.fromhex(os.environ['PC_DATA_KEY']); assert len(key)==32,'Chave deve conter 64 caracteres hexadecimais'
    d=build(a.clima,a.comercial,a.rota); out=Path(a.saida); out.parent.mkdir(parents=True,exist_ok=True); tmp=out.with_suffix('.tmp'); tmp.write_text(encrypt(d,key),encoding='ascii'); tmp.replace(out); print(f'Carga criptografada: {len(d["c"])} clima, {len(d["s"])} comercial, {len(d["b"])} rota.')
if __name__=='__main__': main()
