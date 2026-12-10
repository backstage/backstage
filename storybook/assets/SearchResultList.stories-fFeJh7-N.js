import{j as e,r as o,X as h}from"./iframe-CKNy6aGM.js";import{s as y,M as S}from"./api-DBmu_1v2.js";import{c as L}from"./SearchResult-CgDPSaNQ.js";import{S as s}from"./SearchResultList-CQxARKmB.js";import{S as q}from"./SearchContext-DX-o510M.js";import{L as f}from"./ListItemText-DHl1YSy8.js";import{H as x}from"./DefaultResultListItem-RxhT1EJ7.js";import{C as j}from"./icons-BOxK8cUV.js";import{w as P,c as C}from"./appWrappers-BRC9avVx.js";import{L as w}from"./ListItem-DuIMaJBb.js";import{L as A}from"./ListItemIcon-ClGkhsHs.js";import{c as _}from"./Plugin-mZVooHPC.js";import{S as R}from"./Grid-BaiVd4J7.js";import{L as W}from"./Link-CH6vZLv9.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-CF9KG59I.js";import"./useAsync-DxGzm4ew.js";import"./useMountedState-BRcIvuN1.js";import"./lodash-D4KiLM9j.js";import"./useElementFilter-C7_tFd-s.js";import"./componentData-BM950Y4Z.js";import"./List-CAv-1PVv.js";import"./ListContext-DIaBVsFu.js";import"./translation-D0j5wO4O.js";import"./EmptyState-D5o_KNZU.js";import"./makeStyles-OwkiU48H.js";import"./Progress-Cf2kDBsJ.js";import"./LinearProgress-Cy9gNqor.js";import"./Box-n9X10Iws.js";import"./styled-BvP5Uw3j.js";import"./ResponseErrorPanel-DrNGxN8D.js";import"./ErrorPanel-D_QPsZTn.js";import"./WarningPanel-BMeZCEyR.js";import"./ExpandMore-Bn0QkU7i.js";import"./AccordionDetails-BQiNunNn.js";import"./index-B9sM2jn7.js";import"./Collapse-C7R5nXaZ.js";import"./MarkdownContent-BblpFUBw.js";import"./CopyTextButton-_mpVENTc.js";import"./useCopyToClipboard-DZpwo60b.js";import"./Tooltip-b7os_yT4.js";import"./useObjectRef-C-5JtxzV.js";import"./useOverlayTriggerState-BI-JEyUk.js";import"./utils-75NEmdQi.js";import"./useFocusRing-cyKP6M4h.js";import"./number-xzsMVIgj.js";import"./I18nProvider-BUyGKFuJ.js";import"./useControlledState-BcsFVVkk.js";import"./useTooltipTriggerState-AzEbcS4K.js";import"./animation-x0RlwI42.js";import"./useHover-DdHbntX2.js";import"./ButtonIcon-DTlsDoBO.js";import"./Button-C38E5Xw8.js";import"./Label-Bc9gNGTW.js";import"./Hidden-COjCjqpM.js";import"./useLabel-CWVEEvCP.js";import"./useLabels-D8Tot-nq.js";import"./useButton-z3jC2Er-.js";import"./usePress-CZB9NiP0.js";import"./textSelection-BmWFCMoV.js";import"./getMetaValue-J7iAOG7w.js";import"./index-BNvWvIs0.js";import"./Divider-ZiLG2D7b.js";import"./CodeSnippet-4U4SxidM.js";import"./useApp-BwwL18vP.js";import"./index-DF_PWSq3.js";import"./WebStorage-DSSlhF9K.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-COspdSUC.js";import"./useIsomorphicLayoutEffect-C4cz8-zv.js";import"./BUIProvider-BJ3u6x_Y.js";import"./useRouteRef-25n_z6SO.js";import"./index-q9RLiVQs.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),tt={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
