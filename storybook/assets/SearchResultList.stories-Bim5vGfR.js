import{j as e,r as o,X as h}from"./iframe-C4SoTSOG.js";import{s as y,M as S}from"./api-CoJlDKuH.js";import{c as L}from"./SearchResult-BYPG1JMK.js";import{S as s}from"./SearchResultList-BhyQPHLv.js";import{S as q}from"./SearchContext-BoY60pYh.js";import{L as f}from"./ListItemText-D0b5btyj.js";import{H as x}from"./DefaultResultListItem-vCxVnil-.js";import{C as j}from"./icons-N47hXvyo.js";import{w as P,c as C}from"./appWrappers-CHvvTTcw.js";import{L as w}from"./ListItem-B0k8OQ6l.js";import{L as A}from"./ListItemIcon-Qmunh7OK.js";import{c as _}from"./Plugin-CK5ftVHT.js";import{S as R}from"./Grid-DagZbiyR.js";import{L as W}from"./Link-NdHrk9Tw.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-BcGzQ_oV.js";import"./useAsync-OJSNEHE3.js";import"./useMountedState-DVHst2iu.js";import"./lodash-TIqHiRPn.js";import"./useElementFilter-CMUwPuPN.js";import"./componentData-Cge-8to_.js";import"./List-BjfExLWR.js";import"./ListContext-KvsVxSIx.js";import"./translation-nfpjKiSy.js";import"./EmptyState-HGxSxUeY.js";import"./makeStyles-C5YmILod.js";import"./Progress-GZE5fUou.js";import"./LinearProgress-DZH_wosB.js";import"./Box-4_FKlsTX.js";import"./styled-BZoj_5jb.js";import"./ResponseErrorPanel-BfQ3Rgux.js";import"./ErrorPanel-2ruFmllv.js";import"./WarningPanel-BO7kitxk.js";import"./ExpandMore-Bo6CgkOz.js";import"./AccordionDetails-CiTAx1o0.js";import"./index-B9sM2jn7.js";import"./Collapse-JcMAdF0e.js";import"./MarkdownContent-EDns_ryR.js";import"./CopyTextButton-BYWaTxUI.js";import"./useCopyToClipboard-DQ4g_nBu.js";import"./Tooltip-CX9LTRAl.js";import"./useObjectRef-B_ABXSrM.js";import"./useOverlayTriggerState-COu4nGz_.js";import"./utils-BlJL7LJd.js";import"./useFocusRing-DAI3fRj5.js";import"./number-CAbQVXR7.js";import"./I18nProvider-n1GlmX1O.js";import"./useControlledState-oGOLnJed.js";import"./useTooltipTriggerState-CEA8DfVJ.js";import"./animation-B753j-Er.js";import"./useHover-CrFJdZUW.js";import"./ButtonIcon-D_WP0432.js";import"./Button-C-Zv0qKj.js";import"./Label-CE8CXatf.js";import"./Hidden-CHpNLTyZ.js";import"./useLabel-_Hyy4RBr.js";import"./useLabels-Dfa6q-dz.js";import"./useButton-BH0m6SP3.js";import"./usePress-Bdnoh6bu.js";import"./textSelection-ClO6EZbP.js";import"./getMetaValue-DCF01JJa.js";import"./index-CSJ6xwMw.js";import"./Divider-Cfq-RKzH.js";import"./CodeSnippet-Smolgcv-.js";import"./useApp-CQC1Ahil.js";import"./index-DJHllSuw.js";import"./WebStorage-B_w61uH8.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-BT9EATiq.js";import"./useIsomorphicLayoutEffect-CGMNIzEx.js";import"./BUIProvider-aqW_oSCz.js";import"./useRouteRef-jtOFH2_u.js";import"./index-pZ7yfnhk.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),tt={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
