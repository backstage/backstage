import{j as e,r as o,Z as h}from"./iframe-szdneZM6.js";import{s as y,M as S}from"./api-BTUWYDlX.js";import{c as L}from"./SearchResult-K1fO6LP4.js";import{S as s}from"./SearchResultList-DPIYlTQm.js";import{S as q}from"./SearchContext-ZftTtnF1.js";import{L as f}from"./ListItemText-B-5K7pz2.js";import{H as x}from"./DefaultResultListItem-ZBk2Go6S.js";import{C as j}from"./icons-D4B82iqA.js";import{w as P,c as C}from"./appWrappers-5uVhn7dn.js";import{L as w}from"./ListItem-DPFos1Ld.js";import{L as A}from"./ListItemIcon-zcD3FG83.js";import{c as _}from"./Plugin-BAvVcm5G.js";import{S as R}from"./Grid-SiCYL2Wo.js";import{L as W}from"./Link-B2M_yq-3.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-BqPgCJIU.js";import"./useAsync-vO6_O7KV.js";import"./useMountedState-D-MrosUB.js";import"./lodash-DRPFCqf6.js";import"./useElementFilter-BLKCEMQK.js";import"./componentData-BEBoObwh.js";import"./List-C3w9skM3.js";import"./ListContext-BDK0epAV.js";import"./translation-CCXPK9Ir.js";import"./EmptyState-CskSwryk.js";import"./makeStyles-SgP2m-mJ.js";import"./Progress-BJv08gO2.js";import"./LinearProgress-C6AFGKYn.js";import"./Box-D4YQiuBY.js";import"./styled-DJRbxj96.js";import"./ResponseErrorPanel-CaBSEsYL.js";import"./ErrorPanel-DjncLZDa.js";import"./WarningPanel-PlRnRFrT.js";import"./ExpandMore-wrvE1KXD.js";import"./AccordionDetails-W2kKDiMg.js";import"./index-B9sM2jn7.js";import"./Collapse-CLtQbJnU.js";import"./MarkdownContent-Dea61JNC.js";import"./CopyTextButton-D8RYDRhG.js";import"./useCopyToClipboard-CgbPFgda.js";import"./Tooltip-B7DQDc_E.js";import"./useObjectRef-DE3N0whz.js";import"./useOverlayTriggerState-BwkOyL1n.js";import"./utils-C4RF0IDF.js";import"./filterDOMProps-BJlnOkd3.js";import"./openLink-B_YCBKfk.js";import"./number-WZ2Tg-VC.js";import"./I18nProvider-CtnnjpJf.js";import"./useFocusRing-BHhgOeCh.js";import"./useControlledState-D3yyAaAc.js";import"./useTooltipTriggerState-DniOKFJm.js";import"./animation-VcfWqhW7.js";import"./useHover-DIAovsWe.js";import"./ButtonIcon-CJUI9UDf.js";import"./Button-ClirfJh4.js";import"./Label-CndCL8qM.js";import"./Hidden-DFwQ9UX0.js";import"./useLabel-B6TXdGMb.js";import"./useLabels-x64S6SgS.js";import"./useButton-9_iyBvKn.js";import"./usePress-B_KGYK52.js";import"./textSelection-D9cJ3HeU.js";import"./getMetaValue-D7IbL65h.js";import"./index-DJ_Gw8a6.js";import"./Divider-Bt8kGPba.js";import"./CodeSnippet-C0ftqALu.js";import"./useApp-QawD6r60.js";import"./index-2ao5BfCM.js";import"./WebStorage-Bm0NfoB-.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-Cr9fb2pP.js";import"./useIsomorphicLayoutEffect-DxQJc6PJ.js";import"./BUIProvider-BAhmEzix.js";import"./useRouteRef-NeTiATh4.js";import"./index-IoNi5qzc.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
  return <SearchContextProvider>
      <SearchResultList />
    </SearchContextProvider>;
}`,...n.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <SearchResultList query={query} />;
}`,...a.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, {
    query: () => new Promise<SearchResultSet>(() => {})
  }]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...c.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, {
    query: () => new Promise<SearchResultSet>(() => {
      throw new Error();
    })
  }]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...u.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, new MockSearchApi()]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...m.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, new MockSearchApi()]]}>
      <SearchResultList query={query} noResultsComponent={<ListItemText primary="No results were found" />} />
    </TestApiProvider>;
}`,...p.parameters?.docs?.source}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['custom']
  });
  return <SearchResultList query={query} renderResultItem={({
    type,
    document,
    highlight,
    rank
  }) => {
    switch (type) {
      case 'custom':
        return <CustomResultListItem key={document.location} icon={<CatalogIcon />} result={document} highlight={highlight} rank={rank} />;
      default:
        return <DefaultResultListItem key={document.location} result={document} />;
    }
  }} />;
}`,...l.parameters?.docs?.source}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  const plugin = createPlugin({
    id: 'plugin'
  });
  const DefaultSearchResultListItem = plugin.provide(createSearchResultListItemExtension({
    name: 'DefaultResultListItem',
    component: async () => DefaultResultListItem
  }));
  return <SearchResultList query={query}>
      <DefaultSearchResultListItem />
    </SearchResultList>;
}`,...d.parameters?.docs?.source}}};const ot=["Default","WithQuery","Loading","WithError","WithDefaultNoResultsComponent","WithCustomNoResultsComponent","WithCustomResultItem","WithResultItemExtensions"];export{n as Default,c as Loading,p as WithCustomNoResultsComponent,l as WithCustomResultItem,m as WithDefaultNoResultsComponent,u as WithError,a as WithQuery,d as WithResultItemExtensions,ot as __namedExportsOrder,st as default};
