import{j as e,r as o,Z as h}from"./iframe-CHr1Mr1f.js";import{s as y,M as S}from"./api-BRdCuhhj.js";import{c as L}from"./SearchResult-DB-S0y77.js";import{S as s}from"./SearchResultList-3RxWPbVo.js";import{S as q}from"./SearchContext-CXKpau49.js";import{L as f}from"./ListItemText-CfAncwA_.js";import{H as x}from"./DefaultResultListItem-CT-iblJ5.js";import{C as j}from"./icons-B7tTccWZ.js";import{w as P,c as C}from"./appWrappers-CVHXokBj.js";import{L as w}from"./ListItem-DBLnvCik.js";import{L as A}from"./ListItemIcon-AKdYcvsR.js";import{c as _}from"./Plugin-Cj076yDn.js";import{S as R}from"./Grid-IY0GxIsZ.js";import{L as W}from"./Link-CQPE6qHF.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-DmKch0fc.js";import"./useAsync-DX_AwLm0.js";import"./useMountedState-B8B2JbaS.js";import"./lodash-BKXc0qWz.js";import"./useElementFilter-D6xdxs5g.js";import"./componentData-BCAeJoHf.js";import"./List-Vhe0YpHJ.js";import"./ListContext-ggTsW6Ct.js";import"./translation-GddNfSVT.js";import"./EmptyState-Jcf_xhYp.js";import"./makeStyles-I4qZRc5T.js";import"./Progress-k51teVzk.js";import"./LinearProgress-Ct3jJBJM.js";import"./Box-CGjaBcsL.js";import"./styled-DzYR3Bc0.js";import"./ResponseErrorPanel-DsbgIYjs.js";import"./ErrorPanel-DgSeMzHl.js";import"./WarningPanel-0RasdcnB.js";import"./ExpandMore-YKfpHTjm.js";import"./AccordionDetails-86dN8Xxm.js";import"./index-B9sM2jn7.js";import"./Collapse-BwEsgqMY.js";import"./MarkdownContent-C-PxRCcw.js";import"./CopyTextButton-CSmlYjNl.js";import"./useCopyToClipboard-D1MJ8B7C.js";import"./Tooltip-DwYcGC8Q.js";import"./useObjectRef-Bwaql2A-.js";import"./useOverlayTriggerState-cbgtZx68.js";import"./utils-BQYiFMzT.js";import"./filterDOMProps-DBDzakSp.js";import"./openLink-CVvHQPVr.js";import"./number-CcMRBCSw.js";import"./I18nProvider-SNg35ZO9.js";import"./useFocusRing-BEkBZy44.js";import"./useControlledState-Bsrldiy7.js";import"./useTooltipTriggerState-fBS4lVGx.js";import"./animation-DZyExQU9.js";import"./useHover-CXN9QW42.js";import"./ButtonIcon-DtQyDTCc.js";import"./Button-AjRFD5Xt.js";import"./Label-CsfiQ6Mu.js";import"./Hidden-FmCdvfs2.js";import"./useLabel-DT-iQ2A7.js";import"./useLabels-B69CyS5u.js";import"./useButton-Dh9ZeKZt.js";import"./usePress-Bb4jHhEZ.js";import"./textSelection-BF-nAtVR.js";import"./getMetaValue-BHwnTTcn.js";import"./index-DT31fbvd.js";import"./Divider-CR1Na1Pu.js";import"./CodeSnippet-kT4KyHIJ.js";import"./useApp-p0gqFo6E.js";import"./index-BiPFgPXy.js";import"./WebStorage-BL7EveDf.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-Ck_ceEb7.js";import"./useIsomorphicLayoutEffect-ClUZvO4L.js";import"./BUIProvider-Cepht2Xn.js";import"./useRouteRef-zsKd3fMT.js";import"./index-CEKu_5XJ.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
