import{j as e,r as o,Y as h}from"./iframe-jjS6eylU.js";import{s as y,M as S}from"./api-DqzfAq93.js";import{c as L}from"./SearchResult-fRxFH0mx.js";import{S as s}from"./SearchResultList-OJdFjC1o.js";import{S as q}from"./SearchContext-Dq5yZnz0.js";import{L as f}from"./ListItemText-CTWoTwm1.js";import{H as x}from"./DefaultResultListItem-BKF-5W-S.js";import{C as j}from"./icons-dbH-p9YH.js";import{w as P,c as C}from"./appWrappers-Bnv2aMM7.js";import{L as w}from"./ListItem-DVjV1uef.js";import{L as A}from"./ListItemIcon-BWGEnw-2.js";import{c as _}from"./Plugin-DmOq1_Iw.js";import{S as R}from"./Grid-CQz9jQxQ.js";import{L as W}from"./Link-Bq5mCG1n.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-e-3YDOc0.js";import"./useAsync-Dq07a3b6.js";import"./useMountedState-DKknUJ8k.js";import"./lodash-H2NsgfGU.js";import"./useElementFilter-CTyrP1ju.js";import"./componentData-CF-y2OaW.js";import"./List-BzIcHIAl.js";import"./ListContext-Dhd9NGVb.js";import"./translation-DY-dbDz9.js";import"./EmptyState-Bo6DjUCF.js";import"./makeStyles-DN9JAPld.js";import"./Progress-Xh6LZ93l.js";import"./LinearProgress-Bhc6UfYS.js";import"./Box-BeqrArCB.js";import"./styled-BnRj0rUc.js";import"./ResponseErrorPanel-CzJtZC89.js";import"./ErrorPanel-CB2MM9hz.js";import"./WarningPanel-QKfOm9xq.js";import"./ExpandMore-BVp63ih6.js";import"./AccordionDetails-C7zs3Ivf.js";import"./index-B9sM2jn7.js";import"./Collapse-CuRumWu9.js";import"./MarkdownContent-BoZlj4tk.js";import"./CopyTextButton-5KHw_VmI.js";import"./useCopyToClipboard-CE9YCBsc.js";import"./Tooltip-BuI2VGA0.js";import"./useObjectRef-D2Ev3rzQ.js";import"./useOverlayTriggerState-Dd6FZ7-V.js";import"./utils-CgYfUuxp.js";import"./filterDOMProps-D8vGlrkp.js";import"./openLink-DbbFQ-i4.js";import"./number-BpJKL9Q2.js";import"./I18nProvider-rnOrZR3I.js";import"./useFocusRing-Ci208nbI.js";import"./useControlledState-BNPefBBH.js";import"./useTooltipTriggerState-0G5MszG_.js";import"./animation-DNWrAyMu.js";import"./useHover-CXpcPMUR.js";import"./ButtonIcon-Cicek75R.js";import"./Button-Aj1toD23.js";import"./Label-Cp4PCFaA.js";import"./Hidden-ChOPstBT.js";import"./useLabel-B22XEMGN.js";import"./useLabels-B0nMMSsU.js";import"./useButton-C6_Q6Etp.js";import"./usePress-miOwHerq.js";import"./textSelection-D6bSn2LK.js";import"./getMetaValue-CDNIumLV.js";import"./index-DSTCsFbJ.js";import"./Divider-D0yhmvnv.js";import"./CodeSnippet-DpdcdwzD.js";import"./useApp-CrE6HD3o.js";import"./index-DaftK5RQ.js";import"./WebStorage-xtN6k-71.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-DO9KFGs9.js";import"./useIsomorphicLayoutEffect-j1V762bv.js";import"./BUIProvider-C9z9Znal.js";import"./useRouteRef-B-3wJRyr.js";import"./index-DFUZIDsJ.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
