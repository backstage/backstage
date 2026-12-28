import{j as e,r as o,Z as h}from"./iframe-Cwfxd84X.js";import{s as y,M as S}from"./api-C03IgTlk.js";import{c as L}from"./SearchResult-B_Muk0Qm.js";import{S as s}from"./SearchResultList-af7ANuOs.js";import{S as q}from"./SearchContext-i0S9wL9J.js";import{L as f}from"./ListItemText-DYwcmzhk.js";import{H as x}from"./DefaultResultListItem-Bw9QYK2a.js";import{C as j}from"./icons-CI1gt9xE.js";import{w as P,c as C}from"./appWrappers-BS0pCXJY.js";import{L as w}from"./ListItem-B6mz3t8F.js";import{L as A}from"./ListItemIcon-CxyXlOPC.js";import{c as _}from"./Plugin-E7mIUEd0.js";import{S as R}from"./Grid-Tal3aHRY.js";import{L as W}from"./Link-BCak0Yc7.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-CD6d48-M.js";import"./useAsync-CisKE66v.js";import"./useMountedState-f56gc2L3.js";import"./lodash-Bi5wsHix.js";import"./useElementFilter-dDiu2RFV.js";import"./componentData--sKnNj1l.js";import"./List-BN9zBdpb.js";import"./ListContext-CrAEKFTD.js";import"./translation-s8ui695j.js";import"./EmptyState-BMH4erEW.js";import"./makeStyles-heFLZb9Z.js";import"./Progress-EYNEfUlF.js";import"./LinearProgress-Dpk13EQ0.js";import"./Box-B4DgKTqG.js";import"./styled-Ddr5tRTd.js";import"./ResponseErrorPanel-CNZmaguh.js";import"./ErrorPanel-B3pFG05x.js";import"./WarningPanel-DAJq8Kr3.js";import"./ExpandMore-Syd5RNAY.js";import"./AccordionDetails-CutM3I21.js";import"./index-B9sM2jn7.js";import"./Collapse-BZcZ0yi1.js";import"./MarkdownContent-DsIn03Gt.js";import"./CopyTextButton-DmICEGOi.js";import"./useCopyToClipboard-CJjX73VT.js";import"./Tooltip-D_Oxbhv3.js";import"./useObjectRef-wLxJ2QXz.js";import"./useOverlayTriggerState-CXPfc1r7.js";import"./utils--IbwqUh5.js";import"./filterDOMProps-SqVBlljH.js";import"./openLink-obHgafK9.js";import"./number-Tu81gHvr.js";import"./I18nProvider-Cduov8vt.js";import"./useFocusRing-ct1I2PsY.js";import"./useControlledState-RoRNj7bX.js";import"./useTooltipTriggerState-BopCvH04.js";import"./animation-Cdt7aqR1.js";import"./useHover-F-Zqyvov.js";import"./ButtonIcon-GGvE72QW.js";import"./Button-BJbeLPXM.js";import"./Label-D9bWv_1J.js";import"./Hidden-iRYWaPAD.js";import"./useLabel-CJ4begaz.js";import"./useLabels-BLdhqOvE.js";import"./useButton-BUyGh08D.js";import"./usePress-DZmoTjM5.js";import"./textSelection-BOr35R6k.js";import"./getMetaValue-Ct4QwshI.js";import"./index-BKyn4E7X.js";import"./Divider-BEtkrzWJ.js";import"./CodeSnippet-CMnuIjA3.js";import"./useApp-BsOQS6si.js";import"./index-BCaTiDMj.js";import"./WebStorage-J9JdJLcC.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-9SzZduIV.js";import"./useIsomorphicLayoutEffect-CxDTdVVu.js";import"./BUIProvider-B-LVQRdr.js";import"./useRouteRef-CJYHq3Ks.js";import"./index-6cxpfgv_.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
