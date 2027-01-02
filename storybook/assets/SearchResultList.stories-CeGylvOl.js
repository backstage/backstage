import{j as e,r as o,Z as h}from"./iframe-BNlXRYEK.js";import{s as y,M as S}from"./api-BN5xVI4E.js";import{c as L}from"./SearchResult-C-LVk4NN.js";import{S as s}from"./SearchResultList-Dd_lwXuX.js";import{S as q}from"./SearchContext-CSY88WWR.js";import{L as f}from"./ListItemText-DY2TuBK-.js";import{H as x}from"./DefaultResultListItem-D4U2WSii.js";import{C as j}from"./icons-Bzom61l6.js";import{w as P,c as C}from"./appWrappers-XQZ6DRTO.js";import{L as w}from"./ListItem-hmlZRqw5.js";import{L as A}from"./ListItemIcon-BtyByexz.js";import{c as _}from"./Plugin-D5GVG6Lh.js";import{S as R}from"./Grid-Bmkg7QZS.js";import{L as W}from"./Link-uS5oDYLC.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-BPj4m5rb.js";import"./useAsync-DA8HnUYN.js";import"./useMountedState-DLgLr_Gd.js";import"./lodash-D6VhpK7m.js";import"./useElementFilter-D_5V1P58.js";import"./componentData-Bru02pIs.js";import"./List-Be_IZXOy.js";import"./ListContext-DJycb_06.js";import"./translation-BwVgCFaQ.js";import"./EmptyState-CySVy5QS.js";import"./makeStyles-BQH-pR7l.js";import"./Progress-DVRYVgfg.js";import"./LinearProgress-OMgpRQwq.js";import"./Box-CWU-eLVr.js";import"./styled-CEMagi2J.js";import"./ResponseErrorPanel-C-gLiDPE.js";import"./ErrorPanel-BMGxwAal.js";import"./WarningPanel-XAE7EBqR.js";import"./ExpandMore-RhS8Fn1o.js";import"./AccordionDetails-BA_j7PaI.js";import"./index-B9sM2jn7.js";import"./Collapse-9lgaHJ7X.js";import"./MarkdownContent-D7xtQ_8i.js";import"./CopyTextButton-Dv_VNA8D.js";import"./useCopyToClipboard-Dnp30Q4a.js";import"./index-B-PnN88v.js";import"./Tooltip-CkAoTLiF.js";import"./useObjectRef-DbuQ1aef.js";import"./useOverlayTriggerState-Bx72qMav.js";import"./utils-BOTVp6ol.js";import"./filterDOMProps-B5pX-HQm.js";import"./openLink-AYZy-tfI.js";import"./number-CsVmoC8s.js";import"./I18nProvider-LLVvPA--.js";import"./useFocusRing-B4X02W1m.js";import"./useControlledState-J0ffX50J.js";import"./useTooltipTriggerState-ChjZqTF-.js";import"./animation-DJ-BFd_W.js";import"./useHover-BSW-c3fk.js";import"./ButtonIcon-LGuLqQ64.js";import"./Button-DL57RqGj.js";import"./Label-BNXZUxdo.js";import"./Hidden-35ClmOsw.js";import"./useLabel-Bi-1mg_K.js";import"./useLabels-D8N7RPXj.js";import"./useButton-BKYZAGsZ.js";import"./usePress-BTvEK9jY.js";import"./textSelection-FgOZP2xL.js";import"./getMetaValue-gTVstFQa.js";import"./index-CTeXAkpX.js";import"./Divider-BM9V0GUr.js";import"./CodeSnippet-Chr68KaI.js";import"./useApp-CdUwYFA7.js";import"./index-BV-7PmTv.js";import"./WebStorage-B-k2Wmzc.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-DXZ3v7WO.js";import"./useIsomorphicLayoutEffect-BW0YUz3M.js";import"./BUIProvider-e9feyfW7.js";import"./useRouteRef-DX0URz3B.js";import"./index-BCOPZXyV.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),ot={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};m.__docgenInfo={description:"",methods:[],displayName:"WithError"};u.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
}`,...c.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`() => {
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
}`,...m.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, new MockSearchApi()]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...u.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`() => {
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
}`,...d.parameters?.docs?.source}}};const it=["Default","WithQuery","Loading","WithError","WithDefaultNoResultsComponent","WithCustomNoResultsComponent","WithCustomResultItem","WithResultItemExtensions"];export{n as Default,c as Loading,p as WithCustomNoResultsComponent,l as WithCustomResultItem,u as WithDefaultNoResultsComponent,m as WithError,a as WithQuery,d as WithResultItemExtensions,it as __namedExportsOrder,ot as default};
