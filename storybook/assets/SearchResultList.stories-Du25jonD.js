import{j as e,r as o,Y as h}from"./iframe-lfC7jl7C.js";import{s as y,M as S}from"./api-Od1LKFi0.js";import{c as L}from"./SearchResult-DcO-VoIj.js";import{S as s}from"./SearchResultList-BlUyOJFY.js";import{S as q}from"./SearchContext-BK31WNfD.js";import{L as f}from"./ListItemText-gZ03Knhv.js";import{H as x}from"./DefaultResultListItem-E9yqYuBO.js";import{C as j}from"./icons-2PZ-nnaC.js";import{w as P,c as C}from"./appWrappers-CEkvge8h.js";import{L as w}from"./ListItem-1cBYsync.js";import{L as A}from"./ListItemIcon-BEcR82zT.js";import{c as _}from"./Plugin-D37Lh4-S.js";import{S as R}from"./Grid-Cm1tal2q.js";import{L as W}from"./Link-CqKVhv17.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-DZbBlTdd.js";import"./useAsync-D-jCH9uK.js";import"./useMountedState-TbjaU7Dy.js";import"./lodash-DqeHHF7v.js";import"./useElementFilter-CujX_l9Q.js";import"./componentData-CsVq9SGO.js";import"./List-C8UpW5u0.js";import"./ListContext-B9QR-Z3k.js";import"./translation-BYSsddZo.js";import"./EmptyState-CHpTWqKT.js";import"./makeStyles-Bgh-0x3-.js";import"./Progress-Bpma7vdl.js";import"./LinearProgress-FLyqN08w.js";import"./Box-CwMru1Pq.js";import"./styled-aB_792MA.js";import"./ResponseErrorPanel-BrMJnKUs.js";import"./ErrorPanel-ZGWO2E6L.js";import"./WarningPanel-C4aHMYrX.js";import"./ExpandMore-BUBicLUS.js";import"./AccordionDetails-Ba8vQK03.js";import"./index-B9sM2jn7.js";import"./Collapse-hHcdJSVt.js";import"./MarkdownContent-DBjUXgWV.js";import"./CopyTextButton-F2mQ-rde.js";import"./useCopyToClipboard-8tIjWWcv.js";import"./Tooltip-BlHZn4v8.js";import"./useObjectRef-BiwgDkDQ.js";import"./useOverlayTriggerState-BoXdZB7P.js";import"./utils-C8LdJ9dx.js";import"./filterDOMProps-48ztgx5K.js";import"./number-MtohhvIB.js";import"./I18nProvider-DLFDxFCu.js";import"./useFocusRing-DLd5cX_d.js";import"./useControlledState-DeK50EMv.js";import"./useTooltipTriggerState-Cd4K4yjL.js";import"./animation-B6vZXyhB.js";import"./useHover-B68UpH1p.js";import"./ButtonIcon-mb-9-maH.js";import"./Button-LFv3qPK7.js";import"./Label-DB7UZ7a6.js";import"./Hidden-BHmxfTe0.js";import"./useLabel-DrYRmrvF.js";import"./useLabels-CDykKoxK.js";import"./useButton-CNKPO-Zn.js";import"./usePress-Btf4AdIT.js";import"./textSelection-BKp8C0kn.js";import"./getMetaValue-BGAt79xR.js";import"./index-BQfQN3U6.js";import"./Divider-D_8hzSjF.js";import"./CodeSnippet-BCVk_x6i.js";import"./useApp-VuBtZjyr.js";import"./index-DlmPeFV2.js";import"./WebStorage-DBwemLrH.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-BWJDDyKG.js";import"./useIsomorphicLayoutEffect-DtGdcHlu.js";import"./BUIProvider-DO5sRq4i.js";import"./useRouteRef-CzSzLJ_Y.js";import"./index-PunHDeM8.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),rt={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
}`,...d.parameters?.docs?.source}}};const st=["Default","WithQuery","Loading","WithError","WithDefaultNoResultsComponent","WithCustomNoResultsComponent","WithCustomResultItem","WithResultItemExtensions"];export{n as Default,c as Loading,p as WithCustomNoResultsComponent,l as WithCustomResultItem,m as WithDefaultNoResultsComponent,u as WithError,a as WithQuery,d as WithResultItemExtensions,st as __namedExportsOrder,rt as default};
