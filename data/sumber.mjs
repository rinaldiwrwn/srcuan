import {makeDpop} from "./dpop.mjs";
export const UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const API="https://api.mercari.jp/v2/entities:search";
export async function mercari(keyword,{pageToken="",categoryId=[]}={}){
 const body={userId:"",pageSize:120,pageToken,searchSessionId:crypto.randomUUID().replace(/-/g,""),indexRouting:"INDEX_ROUTING_UNSPECIFIED",thumbnailTypes:[],searchCondition:{keyword,excludeKeyword:"",sort:"SORT_CREATED_TIME",order:"ORDER_DESC",status:["STATUS_ON_SALE"],sizeId:[],categoryId,brandId:[],sellerId:[],priceMin:0,priceMax:0,itemConditionId:[],shippingPayerId:[],shippingFromArea:[],shippingMethod:[],colorId:[],hasCoupon:false,attributes:[],itemTypes:[],skuIds:[]},defaultDatasets:["DATASET_TYPE_MERCARI","DATASET_TYPE_BEYOND"],serviceFrom:"suruga",withItemBrand:true,withItemSize:false,withItemPromotions:true,withItemSizes:true,withShopname:false,withAuction:true};
 const r=await fetch(API,{method:"POST",headers:{DPoP:await makeDpop(API,"POST"),"X-Platform":"web","Content-Type":"application/json; charset=utf-8",Accept:"application/json","User-Agent":UA},body:JSON.stringify(body)});
 if(!r.ok)throw Error("mercari "+r.status);return r.json()}
export async function paypay(query,offset=0){
 const r=await fetch("https://paypayfleamarket.yahoo.co.jp/api/v1/search?"+new URLSearchParams({query,results:"100",offset:String(offset),sort:"openTime",order:"desc",itemStatus:"open"}),{headers:{Accept:"application/json","User-Agent":UA}});
 if(!r.ok)throw Error("paypay "+r.status);return r.json()}
export async function yahoo(p,extra={}){
 const r=await fetch("https://auctions.yahoo.co.jp/search/search?"+new URLSearchParams({p,auccat:"23140",n:"100",b:"1",...extra}),{headers:{"Accept-Language":"ja","User-Agent":UA}});
 const m=(await r.text()).match(/__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);return JSON.parse(m[1]).props.pageProps.initialState.search.items.listing}

const api=async(u,q,f)=>{const r=await fetch(u+q,{headers:{DPoP:await makeDpop(u,"GET"),"X-Platform":"web",Accept:"application/json","User-Agent":UA}});if(r.status===404)return null;if(!r.ok)throw Error("mercari "+r.status);return f((await r.json()).data)};
// status satu listing: {p harga, n bid, e tutup, jual:true bila sudah terjual/ditutup}; null bila halamannya sudah tidak ada
export async function satu(o){
 if(o.s==="m"){if(o.sh)return{};return api("https://api.mercari.jp/items/get",`?id=${o.id}&include_auction=true`,d=>{const a=d.auction_info;return{p:a?.highest_bid||d.price,n:a?.total_bids,e:a?.expected_end_time,jual:d.status!=="on_sale"}})}
 const r=await fetch(o.s==="y"?"https://auctions.yahoo.co.jp/jp/auction/"+o.id:"https://paypayfleamarket.yahoo.co.jp/item/"+o.id,{headers:{"Accept-Language":"ja","User-Agent":UA}});
 if(r.status===404||r.status===410)return null;if(!r.ok)throw Error(o.s+" "+r.status);
 const m=(await r.text()).match(/__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);if(!m)throw Error(o.s+" tanpa data");const st=JSON.parse(m[1]).props.initialState||JSON.parse(m[1]).props.pageProps.initialState;
 if(o.s==="p"){const i=st.itemsState?.items?.item;return i?.id===o.id?{p:i.price,jual:i.status!=="OPEN"}:null}
 const i=st.item?.detail?.item;return i?{p:i.taxinPrice??i.price,n:i.bids,e:Math.round(Date.parse(i.endTime)/1e3),jual:i.status!=="open"}:null}
