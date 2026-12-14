import{j as e,r as o,X as h}from"./iframe-CkqJZGvY.js";import{s as y,M as S}from"./api-DTUBHRci.js";import{c as L}from"./SearchResult-DzuPRurP.js";import{S as s}from"./SearchResultList-CAihvkA-.js";import{S as q}from"./SearchContext-CrDGfJOA.js";import{L as f}from"./ListItemText-BeF2RNwR.js";import{H as x}from"./DefaultResultListItem-DFWkwtxG.js";import{C as j}from"./icons-ClcT7hz7.js";import{w as P,c as C}from"./appWrappers-CIWSWQ01.js";import{L as w}from"./ListItem-r477JF0J.js";import{L as A}from"./ListItemIcon-DxQoUm2v.js";import{c as _}from"./Plugin-CrLMp_c7.js";import{S as R}from"./Grid-DEmIhedq.js";import{L as W}from"./Link-BWrr9tCW.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-BcWil2qg.js";import"./useAsync-2Jg0Mrej.js";import"./useMountedState-kjtWNSL_.js";import"./lodash-CIjNhBDi.js";import"./useElementFilter-Dq3pdEwM.js";import"./componentData-Ccybg_eK.js";import"./List-BqXguQr2.js";import"./ListContext-CK9Y5H2g.js";import"./translation-D__nUgWm.js";import"./EmptyState-xkSoVRef.js";import"./makeStyles-Ckyf9SQk.js";import"./Progress-bUDarDyr.js";import"./LinearProgress-C_MbT6Qd.js";import"./Box-D09ahxGp.js";import"./styled-CaK7pcxh.js";import"./ResponseErrorPanel-CQ12MJL-.js";import"./ErrorPanel-BKZcUKQ7.js";import"./WarningPanel-CzY8ZrXq.js";import"./ExpandMore-AYX39127.js";import"./AccordionDetails-BqM02Gdl.js";import"./index-B9sM2jn7.js";import"./Collapse-QrOqQTxg.js";import"./MarkdownContent-DUIFhslO.js";import"./CopyTextButton-DhBsvU0p.js";import"./useCopyToClipboard-vC9IvXzN.js";import"./Tooltip-CH2hukdY.js";import"./useObjectRef-CMKNLBoL.js";import"./useOverlayTriggerState-3pawF-pw.js";import"./utils-DsH8sGvN.js";import"./useFocusRing-COlkqzqE.js";import"./number-CPKoIq1q.js";import"./I18nProvider-Blwe62IV.js";import"./useControlledState-D_trVoOQ.js";import"./useTooltipTriggerState-BlLcKhxy.js";import"./animation-QU6G0sI5.js";import"./useHover-DOe1KWLZ.js";import"./ButtonIcon-gWyKpNSX.js";import"./Button-CElmwNXe.js";import"./Label-CbgCh6zL.js";import"./Hidden-QgXhmrcT.js";import"./useLabel-D72IU8Oa.js";import"./useLabels-UsdVi2gA.js";import"./useButton-D06NGhRx.js";import"./usePress-XtvZkc-t.js";import"./textSelection-DngYF2qq.js";import"./getMetaValue-D9X3JnCC.js";import"./index-FsecefJZ.js";import"./Divider-Dfwe18Ap.js";import"./CodeSnippet-BYfnnkgX.js";import"./useApp-D3xTIluV.js";import"./index-Du8qmEem.js";import"./WebStorage-DvX6Buk-.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-54PfpAez.js";import"./useIsomorphicLayoutEffect-xvoD7YA8.js";import"./BUIProvider-CtbIsTM_.js";import"./useRouteRef-BPDKqInH.js";import"./index-Cz2ax-aX.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),tt={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
}`,...d.parameters?.docs?.source}}};const rt=["Default","WithQuery","Loading","WithError","WithDefaultNoResultsComponent","WithCustomNoResultsComponent","WithCustomResultItem","WithResultItemExtensions"];export{n as Default,c as Loading,p as WithCustomNoResultsComponent,l as WithCustomResultItem,m as WithDefaultNoResultsComponent,u as WithError,a as WithQuery,d as WithResultItemExtensions,rt as __namedExportsOrder,tt as default};
