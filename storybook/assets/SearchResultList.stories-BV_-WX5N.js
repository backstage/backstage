import{j as e,r as o,X as h}from"./iframe-Xqj5exDl.js";import{s as y,M as S}from"./api-DfEF2WwC.js";import{c as L}from"./SearchResult-DHBajNso.js";import{S as s}from"./SearchResultList-D1W-0mzK.js";import{S as q}from"./SearchContext-Bda0I2Oc.js";import{L as f}from"./ListItemText-TOv-8r0i.js";import{H as x}from"./DefaultResultListItem-DVKX_nfs.js";import{C as j}from"./icons-B5pULFzV.js";import{w as P,c as C}from"./appWrappers-C-LlfdbO.js";import{L as w}from"./ListItem-D-cz_zQ3.js";import{L as A}from"./ListItemIcon-DvLkHEKA.js";import{c as _}from"./Plugin-B4MLnOD9.js";import{S as R}from"./Grid-Hy0dlM_k.js";import{L as W}from"./Link-PMSAwojS.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-C9KFNZue.js";import"./useAsync-Br5zWbw_.js";import"./useMountedState-BqZrT9v7.js";import"./lodash-aPqeqUtF.js";import"./useElementFilter-DBXfrrrh.js";import"./componentData-BOfxTiWs.js";import"./List-AeFJC1k5.js";import"./ListContext-No5w5Upa.js";import"./translation-CNH0xCfj.js";import"./EmptyState-BqQcV4ms.js";import"./makeStyles-CtoWRnlV.js";import"./Progress-CDBuTASh.js";import"./LinearProgress-Db6YBh-w.js";import"./Box-DuWJwARr.js";import"./styled-CiAGlbhE.js";import"./ResponseErrorPanel-B0D-eIQj.js";import"./ErrorPanel-DVbWEfaV.js";import"./WarningPanel-D86e0cXw.js";import"./ExpandMore-CURBQT9V.js";import"./AccordionDetails-DaKVUoBU.js";import"./index-B9sM2jn7.js";import"./Collapse-BbnRn2iy.js";import"./MarkdownContent-hYntZexJ.js";import"./CopyTextButton-BSlPYbbq.js";import"./useCopyToClipboard-W-_18fRO.js";import"./Tooltip-B5k80kIv.js";import"./useObjectRef-Bhc-SuuZ.js";import"./useOverlayTriggerState-Ros1DVS5.js";import"./utils-aMtN-DCR.js";import"./useFocusRing-Cvkhu5_n.js";import"./number-DRbb1YGk.js";import"./I18nProvider-DHf_0bRa.js";import"./useControlledState-GUtw7vz7.js";import"./useTooltipTriggerState-NI4cQ-6o.js";import"./animation-C-MYs_Sl.js";import"./useHover-Dd2UVNmq.js";import"./ButtonIcon-B2jpavF-.js";import"./Button-BHNIYcYh.js";import"./Label-C-tcBRit.js";import"./Hidden-Rzz-Q1wq.js";import"./useLabel-sgdGvkTj.js";import"./useLabels-Cewbn2iM.js";import"./useButton-CBdXi3VR.js";import"./usePress-ekQIpkPe.js";import"./textSelection-BqDlJln0.js";import"./getMetaValue-ymXTSrnr.js";import"./index-Emym6ZCg.js";import"./Divider-By_ab9YC.js";import"./CodeSnippet-CUSSb3vC.js";import"./useApp-DWMOCidb.js";import"./index-DVwbtEVk.js";import"./WebStorage-Bzway4w6.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-DXo_G57A.js";import"./useIsomorphicLayoutEffect-BJ0CyJDy.js";import"./BUIProvider-DKvu_SuR.js";import"./useRouteRef-DOBd3kI6.js";import"./index-CNiz3oPz.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),tt={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
