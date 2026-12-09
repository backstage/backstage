import{j as e,r as o,X as h}from"./iframe-CUQXiXDc.js";import{s as y,M as S}from"./api-DQVqeqAK.js";import{c as L}from"./SearchResult-CzwBwdpC.js";import{S as s}from"./SearchResultList-DHaPf-vN.js";import{S as q}from"./SearchContext-D_uGgX8Y.js";import{L as f}from"./ListItemText-hCJcdEXD.js";import{H as x}from"./DefaultResultListItem-UigNfDQB.js";import{C as j}from"./icons-Bu9p_Hrj.js";import{w as P,c as C}from"./appWrappers-DxO5Ydaz.js";import{L as w}from"./ListItem-FIp0NzeX.js";import{L as A}from"./ListItemIcon-CLVSyYui.js";import{c as _}from"./Plugin-Cm054mMK.js";import{S as R}from"./Grid-BL08bLsa.js";import{L as W}from"./Link-SXGAPr8E.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-ChrshhQP.js";import"./useAsync-Cnly1sTs.js";import"./useMountedState-LdPVfDio.js";import"./lodash-Bn1EaT8e.js";import"./useElementFilter-CjhWMyZR.js";import"./componentData-B98iYT6M.js";import"./List-BeLcPIeo.js";import"./ListContext-B47Zb2D9.js";import"./translation-rBcVJiML.js";import"./EmptyState-nwcLFCle.js";import"./makeStyles-BVTMiyqn.js";import"./Progress-CKA40O-h.js";import"./LinearProgress-Dz4z7tRL.js";import"./Box-DDPyNlSW.js";import"./styled-CSoFuhvN.js";import"./ResponseErrorPanel-Cv48YCmM.js";import"./ErrorPanel-D_4GB3c0.js";import"./WarningPanel-kePs-2YK.js";import"./ExpandMore-Dt5G0xIz.js";import"./AccordionDetails-kXdMUj7c.js";import"./index-B9sM2jn7.js";import"./Collapse-DhYZsXYh.js";import"./MarkdownContent-BfU5lMPn.js";import"./CopyTextButton-DZcEr58b.js";import"./useCopyToClipboard-CDKXfl8y.js";import"./Tooltip-Bo0A-Q9t.js";import"./useObjectRef-dBJURrSR.js";import"./useOverlayTriggerState-DIviif5U.js";import"./utils-BBP819Ef.js";import"./useFocusRing-C5owfsOC.js";import"./number-DaBBEI3G.js";import"./I18nProvider-C8KehtUU.js";import"./useControlledState-jAypMb1J.js";import"./useTooltipTriggerState-DJfBX-r4.js";import"./animation-09Y9if9e.js";import"./useHover-DY71O5fu.js";import"./ButtonIcon-BknpskHj.js";import"./Button-sbBGmnmI.js";import"./Label-DnWFUGRq.js";import"./Hidden-DNavN75L.js";import"./useLabel-D2bgC4WL.js";import"./useLabels-B56D7iEC.js";import"./useButton-D-o1B8BP.js";import"./usePress-xyHgSyOb.js";import"./textSelection-BGB4qkFx.js";import"./getMetaValue-7iKoEEAx.js";import"./index-Cza6bXNi.js";import"./Divider-BYVaQGhl.js";import"./CodeSnippet-q9CeLtJ7.js";import"./useApp-mriwd8b_.js";import"./index-YXgyibvs.js";import"./WebStorage-DHVC_DHw.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-Bxk1vnLJ.js";import"./useIsomorphicLayoutEffect-B_ffcNJb.js";import"./BUIProvider-DMlbhjXl.js";import"./useRouteRef-DzJRIf_-.js";import"./index-Dd4fi1Fq.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),tt={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
