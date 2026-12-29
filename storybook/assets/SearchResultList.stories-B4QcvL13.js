import{j as e,r as o,Z as h}from"./iframe-DFggDLQ0.js";import{s as y,M as S}from"./api-AXwu8huz.js";import{c as L}from"./SearchResult-BYUGNdwE.js";import{S as s}from"./SearchResultList-DFR4uaQj.js";import{S as q}from"./SearchContext-DVgqeOyJ.js";import{L as f}from"./ListItemText-7o3KYGAm.js";import{H as x}from"./DefaultResultListItem-Cp96Tvhd.js";import{C as j}from"./icons-686uu2--.js";import{w as P,c as C}from"./appWrappers-BAK8U0RM.js";import{L as w}from"./ListItem-CelnymNa.js";import{L as A}from"./ListItemIcon-DXdsns4D.js";import{c as _}from"./Plugin-q7Rloa6z.js";import{S as R}from"./Grid-D6g8TUk8.js";import{L as W}from"./Link-DIMVRPlg.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-M_plqdMz.js";import"./useAsync-eM2B-r_8.js";import"./useMountedState-CsoZlXxs.js";import"./lodash-CFW3AhC0.js";import"./useElementFilter-BZjB9lN7.js";import"./componentData-Cg9jgGFi.js";import"./List-CvgGnR9H.js";import"./ListContext-DNiX80zx.js";import"./translation-CNCCrTBs.js";import"./EmptyState-DpmGoufp.js";import"./makeStyles-B3B_UzSr.js";import"./Progress-DeNrm2I4.js";import"./LinearProgress-DE5arQo_.js";import"./Box-Dy7bpnW8.js";import"./styled-DnyVBEdI.js";import"./ResponseErrorPanel-DeZw3tzJ.js";import"./ErrorPanel-BjHjfN91.js";import"./WarningPanel-D4h0WDB-.js";import"./ExpandMore-DODbHxVS.js";import"./AccordionDetails-Bj17AIJe.js";import"./index-B9sM2jn7.js";import"./Collapse-DrwPMBYt.js";import"./MarkdownContent-bDYKoZp2.js";import"./CopyTextButton-BK7OKbqh.js";import"./useCopyToClipboard-BS1W5s5o.js";import"./Tooltip-gmR7BML3.js";import"./useObjectRef-LOFLeKVf.js";import"./useOverlayTriggerState-Bb-uIT7W.js";import"./utils-BDeqIYzX.js";import"./filterDOMProps-DsciZ2qO.js";import"./openLink-Du8f0m7Z.js";import"./number-BV21aUUQ.js";import"./I18nProvider-By0Dn4kf.js";import"./useFocusRing-BC2_2NH6.js";import"./useControlledState-MG1RLIL1.js";import"./useTooltipTriggerState-DyqGvvyl.js";import"./animation-C6nsvywv.js";import"./useHover-7tp7dFT9.js";import"./ButtonIcon-u1_Kt-B9.js";import"./Button-BXPiNuur.js";import"./Label-D885-jyb.js";import"./Hidden-DUewrXHX.js";import"./useLabel-d-scpnUk.js";import"./useLabels-C6mJ--EZ.js";import"./useButton-g4upYRTc.js";import"./usePress-CaH8MoJJ.js";import"./textSelection-Dpf8aiEl.js";import"./getMetaValue-Bp1S9QOC.js";import"./index-B0fvM41_.js";import"./Divider-B76q8G3I.js";import"./CodeSnippet-CYTT0juu.js";import"./useApp-CEsrOti5.js";import"./index-CXPztUnl.js";import"./WebStorage-BZIPAeux.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-WxtmS4RY.js";import"./useIsomorphicLayoutEffect-C9weZTKW.js";import"./BUIProvider-ECuJ9-5B.js";import"./useRouteRef-DwDEzEAk.js";import"./index-6b55QQco.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
