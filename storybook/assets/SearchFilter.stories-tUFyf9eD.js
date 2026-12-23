import{r as F,j as t,K as Y,P as S,Y as H}from"./iframe-Czp0IO4u.js";import{s as J,M as Q}from"./api-Bye6opKN.js";import{l as X}from"./lodash-BIiJb8PW.js";import{a as Z}from"./useAsync-z29NGeHy.js";import{u as ee}from"./useDebounce-BE8P69c7.js";import{u as N,S as te}from"./SearchContext-CWcX3cJK.js";import{A as re}from"./Autocomplete-YLRHSRaY.js";import{C as ae}from"./Chip-BS6Qzxey.js";import{T as ne}from"./TextField-CfIU_pI-.js";import{s as se}from"./translation-PmzTWOQF.js";import{a as U,F as le}from"./FormLabel-mqaZ_DX1.js";import{F as ie}from"./FormControlLabel-DSlFEsUD.js";import{C as oe}from"./Checkbox-BI7glSZ_.js";import{m as ue}from"./makeStyles-j7OK5hhA.js";import{S as ce}from"./Select-Bph09niG.js";import{S as $}from"./Grid-Bnrb_rn-.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-DCH-TnqQ.js";import"./useMountedState-DBPI4aRi.js";import"./Popper-3knIXjsu.js";import"./Portal-B6OxfFsW.js";import"./ListSubheader-Dkbt7GQ1.js";import"./Select-b1RZJOV8.js";import"./index-B9sM2jn7.js";import"./Popover-v2VfvxqE.js";import"./Modal-CEFlmgsj.js";import"./classCallCheck-CJbo0-Fb.js";import"./List-CfYa4neU.js";import"./ListContext-BDGk_PGl.js";import"./formControlState-DhwuC-Cb.js";import"./InputLabel-BHu8RIWJ.js";import"./SwitchBase-B7jdz0hu.js";import"./Cancel-VzjD4npe.js";import"./createStyles-Bp4GwXob.js";import"./createStyles-yD3y8ldD.js";import"./Box-CNFftkIK.js";import"./styled-DvpQmEJf.js";import"./MenuItem-nOuL9skG.js";import"./ListItem-CnJplLoU.js";function w(e){if(e!==void 0)return Array.isArray(e)?e.map(r=>w(r)):typeof e=="string"?{value:e,label:e}:e}const W=(e,r,s=[],n=250)=>{const a=F.useRef({}),l=F.useCallback(async i=>(await e?.(i))?.map(y=>w(y))||[],[e]),[h,m]=Z(l,[r],{loading:!0});if(ee(()=>{a.current[r]===void 0&&(a.current[r]=m(r).then(i=>(a.current[r]=i,i)))},n,[m,r]),s.length)return{loading:!1,value:s};const f=a.current[r];return Array.isArray(f)?{loading:!1,value:f}:h},R=(e,r)=>{const{setFilters:s}=N();F.useEffect(()=>{r&&[r].flat().length>0&&s(n=>({...n,[e]:r}))},[])},B=e=>{const{className:r,defaultValue:s,name:n,values:a,valuesDebounceMs:l,label:h,filterSelectedOptions:m,limitTags:f,multiple:i}=e,[y,x]=F.useState("");R(n,s);const v=typeof a=="function"?a:void 0,A=typeof a=="function"?void 0:a?.map(u=>w(u)),{value:j,loading:o}=W(v,y,A,l),{filters:p,setFilters:k}=N(),d=p[n],T=F.useMemo(()=>w(d)||(i?[]:null),[d,i]),q=(u,g)=>{k(E=>{const{[n]:L,...O}=E;return g?{...O,[n]:Array.isArray(g)?g.map(K=>K.value):g.value}:{...O}})},b=u=>t.jsx(ne,{...u,name:"search",variant:"outlined",label:h,fullWidth:!0}),M=(u,g)=>u.map((E,L)=>t.jsx(ae,{label:E.label,color:"primary",...g({index:L})}));return t.jsx(re,{filterSelectedOptions:m,limitTags:f,multiple:i,className:r,id:`${i?"multi-":""}select-filter-${n}--select`,options:j||[],loading:o,value:T,onChange:q,onInputChange:(u,g)=>x(g),getOptionLabel:u=>u.label,renderInput:b,renderTags:M})};B.__docgenInfo={description:"@public",methods:[],displayName:"AutocompleteFilter",props:{className:{required:!1,tsType:{name:"string"},description:""},name:{required:!0,tsType:{name:"string"},description:""},label:{required:!1,tsType:{name:"string"},description:""},values:{required:!1,tsType:{name:"union",raw:"FilterValue[] | ((partial: string) => Promise<FilterValue[]>)",elements:[{name:"Array",elements:[{name:"union",raw:"string | FilterValueWithLabel",elements:[{name:"string"},{name:"signature",type:"object",raw:"{ value: string; label: string }",signature:{properties:[{key:"value",value:{name:"string",required:!0}},{key:"label",value:{name:"string",required:!0}}]}}]}],raw:"FilterValue[]"},{name:"unknown"}]},description:`Either an array of values directly, or an async function to return a list
of values to be used in the filter. In the autocomplete filter, the last
input value is provided as an input to allow values to be filtered. This
function is debounced and values cached.`},defaultValue:{required:!1,tsType:{name:"union",raw:"string[] | string | null",elements:[{name:"Array",elements:[{name:"string"}],raw:"string[]"},{name:"string"},{name:"null"}]},description:""},valuesDebounceMs:{required:!1,tsType:{name:"number"},description:`Debounce time in milliseconds, used when values is an async callback.
Defaults to 250ms.`},filterSelectedOptions:{required:!1,tsType:{name:"boolean"},description:""},limitTags:{required:!1,tsType:{name:"number"},description:""},multiple:{required:!1,tsType:{name:"boolean"},description:""}}};const me=ue({label:{textTransform:"capitalize"},checkboxWrapper:{display:"flex",alignItems:"center",width:"100%"},textWrapper:{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}),z=e=>{const{className:r,defaultValue:s,label:n,name:a,values:l=[],valuesDebounceMs:h}=e,m=me(),{filters:f,setFilters:i}=N();R(a,s);const y=typeof l=="function"?l:void 0,x=typeof l=="function"?void 0:l.map(o=>w(o)),{value:v=[],loading:A}=W(y,"",x,h),j=o=>{const{target:{value:p,checked:k}}=o;i(d=>{const{[a]:T,...q}=d,b=(T||[]).filter(u=>u!==p),M=k?[...b,p]:b;return M.length?{...q,[a]:M}:q})};return t.jsxs(U,{className:r,disabled:A,fullWidth:!0,"data-testid":"search-checkboxfilter-next",children:[!!n&&t.jsx(le,{className:m.label,children:n}),v.map(({value:o,label:p})=>t.jsx(ie,{classes:{root:m.checkboxWrapper,label:m.textWrapper},label:p,control:t.jsx(oe,{color:"primary",inputProps:{"aria-labelledby":p},value:o,name:p,onChange:j,checked:(f[a]??[]).includes(o)})},o))]})},G=e=>{const{className:r,defaultValue:s,label:n,name:a,values:l,valuesDebounceMs:h}=e,{t:m}=Y(se);R(a,s);const f=typeof l=="function"?l:void 0,i=typeof l=="function"?void 0:l?.map(d=>w(d)),{value:y=[],loading:x}=W(f,"",i,h),v=F.useRef(globalThis.crypto.randomUUID()),A={value:v.current,label:m("searchFilter.allOptionTitle")},{filters:j,setFilters:o}=N(),p=d=>{o(T=>{const{[a]:q,...b}=T;return d!==v.current?{...b,[a]:d}:b})},k=[A,...y];return t.jsx(U,{disabled:x,className:r,variant:"filled",fullWidth:!0,"data-testid":"search-selectfilter-next",children:t.jsx(ce,{label:n??X.capitalize(a),selected:j[a]||v.current,onChange:p,items:k})})},c=Object.assign(e=>{const{component:r,...s}=e;return t.jsx(r,{...s})},{Checkbox:e=>t.jsx(c,{...e,component:z}),Select:e=>t.jsx(c,{...e,component:G}),Autocomplete:e=>t.jsx(c,{...e,component:B})});z.__docgenInfo={description:"@public",methods:[],displayName:"CheckboxFilter",props:{className:{required:!1,tsType:{name:"string"},description:""},name:{required:!0,tsType:{name:"string"},description:""},label:{required:!1,tsType:{name:"string"},description:""},values:{required:!1,tsType:{name:"union",raw:"FilterValue[] | ((partial: string) => Promise<FilterValue[]>)",elements:[{name:"Array",elements:[{name:"union",raw:"string | FilterValueWithLabel",elements:[{name:"string"},{name:"signature",type:"object",raw:"{ value: string; label: string }",signature:{properties:[{key:"value",value:{name:"string",required:!0}},{key:"label",value:{name:"string",required:!0}}]}}]}],raw:"FilterValue[]"},{name:"unknown"}]},description:`Either an array of values directly, or an async function to return a list
of values to be used in the filter. In the autocomplete filter, the last
input value is provided as an input to allow values to be filtered. This
function is debounced and values cached.`},defaultValue:{required:!1,tsType:{name:"union",raw:"string[] | string | null",elements:[{name:"Array",elements:[{name:"string"}],raw:"string[]"},{name:"string"},{name:"null"}]},description:""},valuesDebounceMs:{required:!1,tsType:{name:"number"},description:`Debounce time in milliseconds, used when values is an async callback.
Defaults to 250ms.`}}};G.__docgenInfo={description:"@public",methods:[],displayName:"SelectFilter",props:{className:{required:!1,tsType:{name:"string"},description:""},name:{required:!0,tsType:{name:"string"},description:""},label:{required:!1,tsType:{name:"string"},description:""},values:{required:!1,tsType:{name:"union",raw:"FilterValue[] | ((partial: string) => Promise<FilterValue[]>)",elements:[{name:"Array",elements:[{name:"union",raw:"string | FilterValueWithLabel",elements:[{name:"string"},{name:"signature",type:"object",raw:"{ value: string; label: string }",signature:{properties:[{key:"value",value:{name:"string",required:!0}},{key:"label",value:{name:"string",required:!0}}]}}]}],raw:"FilterValue[]"},{name:"unknown"}]},description:`Either an array of values directly, or an async function to return a list
of values to be used in the filter. In the autocomplete filter, the last
input value is provided as an input to allow values to be filtered. This
function is debounced and values cached.`},defaultValue:{required:!1,tsType:{name:"union",raw:"string[] | string | null",elements:[{name:"Array",elements:[{name:"string"}],raw:"string[]"},{name:"string"},{name:"null"}]},description:""},valuesDebounceMs:{required:!1,tsType:{name:"number"},description:`Debounce time in milliseconds, used when values is an async callback.
Defaults to 250ms.`}}};c.__docgenInfo={description:"@public",methods:[],displayName:"SearchFilter",props:{className:{required:!1,tsType:{name:"string"},description:""},name:{required:!0,tsType:{name:"string"},description:""},label:{required:!1,tsType:{name:"string"},description:""},values:{required:!1,tsType:{name:"union",raw:"FilterValue[] | ((partial: string) => Promise<FilterValue[]>)",elements:[{name:"Array",elements:[{name:"union",raw:"string | FilterValueWithLabel",elements:[{name:"string"},{name:"signature",type:"object",raw:"{ value: string; label: string }",signature:{properties:[{key:"value",value:{name:"string",required:!0}},{key:"label",value:{name:"string",required:!0}}]}}]}],raw:"FilterValue[]"},{name:"unknown"}]},description:`Either an array of values directly, or an async function to return a list
of values to be used in the filter. In the autocomplete filter, the last
input value is provided as an input to allow values to be filtered. This
function is debounced and values cached.`},defaultValue:{required:!1,tsType:{name:"union",raw:"string[] | string | null",elements:[{name:"Array",elements:[{name:"string"}],raw:"string[]"},{name:"string"},{name:"null"}]},description:""},valuesDebounceMs:{required:!1,tsType:{name:"number"},description:`Debounce time in milliseconds, used when values is an async callback.
Defaults to 250ms.`},component:{required:!0,tsType:{name:"signature",type:"function",raw:"(props: SearchFilterComponentProps) => ReactElement",signature:{arguments:[{type:{name:"signature",type:"object",raw:`{
  className?: string;
  name: string;
  label?: string;
  /**
   * Either an array of values directly, or an async function to return a list
   * of values to be used in the filter. In the autocomplete filter, the last
   * input value is provided as an input to allow values to be filtered. This
   * function is debounced and values cached.
   */
  values?: FilterValue[] | ((partial: string) => Promise<FilterValue[]>);
  defaultValue?: string[] | string | null;
  /**
   * Debounce time in milliseconds, used when values is an async callback.
   * Defaults to 250ms.
   */
  valuesDebounceMs?: number;
}`,signature:{properties:[{key:"className",value:{name:"string",required:!1}},{key:"name",value:{name:"string",required:!0}},{key:"label",value:{name:"string",required:!1}},{key:"values",value:{name:"union",raw:"FilterValue[] | ((partial: string) => Promise<FilterValue[]>)",elements:[{name:"Array",elements:[{name:"union",raw:"string | FilterValueWithLabel",elements:[{name:"string"},{name:"signature",type:"object",raw:"{ value: string; label: string }",signature:{properties:[{key:"value",value:{name:"string",required:!0}},{key:"label",value:{name:"string",required:!0}}]}}]}],raw:"FilterValue[]"},{name:"unknown"}],required:!1},description:`Either an array of values directly, or an async function to return a list
of values to be used in the filter. In the autocomplete filter, the last
input value is provided as an input to allow values to be filtered. This
function is debounced and values cached.`},{key:"defaultValue",value:{name:"union",raw:"string[] | string | null",elements:[{name:"Array",elements:[{name:"string"}],raw:"string[]"},{name:"string"},{name:"null"}],required:!1}},{key:"valuesDebounceMs",value:{name:"number",required:!1},description:`Debounce time in milliseconds, used when values is an async callback.
Defaults to 250ms.`}]}},name:"props"}],return:{name:"ReactElement"}}},description:""},debug:{required:!1,tsType:{name:"boolean"},description:""}}};const Qe={title:"Plugins/Search/SearchFilter",component:c,decorators:[e=>t.jsx(H,{apis:[[J,new Q]],children:t.jsx(te,{children:t.jsx($,{container:!0,direction:"row",children:t.jsx($,{item:!0,xs:4,children:t.jsx(e,{})})})})})],tags:["!manifest"]},V=()=>t.jsx(S,{style:{padding:10},children:t.jsx(c.Checkbox,{name:"Search Checkbox Filter",values:["value1","value2"]})}),C=()=>t.jsx(S,{style:{padding:10},children:t.jsx(c.Select,{label:"Search Select Filter",name:"select_filter",values:["value1","value2"]})}),_=()=>t.jsx(S,{style:{padding:10},children:t.jsx(c.Select,{label:"Asynchronous Values",name:"async_values",values:async()=>(await(await fetch("https://swapi.dev/api/planets")).json()).results.map(s=>s.name)})}),P=()=>t.jsx(S,{style:{padding:10},children:t.jsx(c.Autocomplete,{name:"autocomplete",label:"Single-Select Autocomplete Filter",values:["value1","value2"]})}),D=()=>t.jsx(S,{style:{padding:10},children:t.jsx(c.Autocomplete,{multiple:!0,name:"autocomplete",label:"Multi-Select Autocomplete Filter",values:["value1","value2"]})}),I=()=>t.jsx(S,{style:{padding:10},children:t.jsx(c.Autocomplete,{multiple:!0,name:"starwarsPerson",label:"Starwars Character",values:async e=>e===""?[]:(await(await fetch(`https://swapi.dev/api/people?search=${encodeURIComponent(e)}`)).json()).results.map(n=>n.name)})});V.__docgenInfo={description:"",methods:[],displayName:"CheckBoxFilter"};C.__docgenInfo={description:"",methods:[],displayName:"SelectFilter"};_.__docgenInfo={description:"",methods:[],displayName:"AsyncSelectFilter"};P.__docgenInfo={description:"",methods:[],displayName:"Autocomplete"};D.__docgenInfo={description:"",methods:[],displayName:"MultiSelectAutocomplete"};I.__docgenInfo={description:"",methods:[],displayName:"AsyncMultiSelectAutocomplete"};V.parameters={...V.parameters,docs:{...V.parameters?.docs,source:{originalSource:`() => {
  return <Paper style={{
    padding: 10
  }}>
      <SearchFilter.Checkbox name="Search Checkbox Filter" values={['value1', 'value2']} />
    </Paper>;
}`,...V.parameters?.docs?.source}}};C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`() => {
  return <Paper style={{
    padding: 10
  }}>
      <SearchFilter.Select label="Search Select Filter" name="select_filter" values={['value1', 'value2']} />
    </Paper>;
}`,...C.parameters?.docs?.source}}};_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`() => {
  return <Paper style={{
    padding: 10
  }}>
      <SearchFilter.Select label="Asynchronous Values" name="async_values" values={async () => {
      const response = await fetch('https://swapi.dev/api/planets');
      const json: {
        results: Array<{
          name: string;
        }>;
      } = await response.json();
      return json.results.map(r => r.name);
    }} />
    </Paper>;
}`,..._.parameters?.docs?.source}}};P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`() => {
  return <Paper style={{
    padding: 10
  }}>
      <SearchFilter.Autocomplete name="autocomplete" label="Single-Select Autocomplete Filter" values={['value1', 'value2']} />
    </Paper>;
}`,...P.parameters?.docs?.source}}};D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`() => {
  return <Paper style={{
    padding: 10
  }}>
      <SearchFilter.Autocomplete multiple name="autocomplete" label="Multi-Select Autocomplete Filter" values={['value1', 'value2']} />
    </Paper>;
}`,...D.parameters?.docs?.source}}};I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`() => {
  return <Paper style={{
    padding: 10
  }}>
      <SearchFilter.Autocomplete multiple name="starwarsPerson" label="Starwars Character" values={async partial => {
      if (partial === '') return [];
      const response = await fetch(\`https://swapi.dev/api/people?search=\${encodeURIComponent(partial)}\`);
      const json: {
        results: Array<{
          name: string;
        }>;
      } = await response.json();
      return json.results.map(r => r.name);
    }} />
    </Paper>;
}`,...I.parameters?.docs?.source}}};const Xe=["CheckBoxFilter","SelectFilter","AsyncSelectFilter","Autocomplete","MultiSelectAutocomplete","AsyncMultiSelectAutocomplete"];export{I as AsyncMultiSelectAutocomplete,_ as AsyncSelectFilter,P as Autocomplete,V as CheckBoxFilter,D as MultiSelectAutocomplete,C as SelectFilter,Xe as __namedExportsOrder,Qe as default};
