import{j as e,r as o,Y as h}from"./iframe-JKEAQgqv.js";import{s as y,M as S}from"./api-BjOlYRzp.js";import{c as L}from"./SearchResult-ChcUSu0e.js";import{S as s}from"./SearchResultList-BJ2JusNs.js";import{S as q}from"./SearchContext-Dyi4pZCp.js";import{L as f}from"./ListItemText-BMznHfzj.js";import{H as x}from"./DefaultResultListItem-DAjN8ooc.js";import{C as j}from"./icons-C5ab3w1q.js";import{w as P,c as C}from"./appWrappers-CnHzVnNt.js";import{L as w}from"./ListItem-CuhhgBaR.js";import{L as A}from"./ListItemIcon-llPv46F6.js";import{c as _}from"./Plugin-C_ZAp7ub.js";import{S as R}from"./Grid-eroz3ZRH.js";import{L as W}from"./Link-BvzeDwvO.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-wh69FjkP.js";import"./useAsync-IH2Q9Wyg.js";import"./useMountedState-CKk2oh65.js";import"./lodash-BWjfBRkZ.js";import"./useElementFilter-CBnR9OIv.js";import"./componentData-NEK_a3Kw.js";import"./List-BQjDPMLi.js";import"./ListContext-B6fiiOO4.js";import"./translation-B1_CtgoB.js";import"./EmptyState-EtAZ7BjO.js";import"./makeStyles-3tSbU9PW.js";import"./Progress-C0G_EMoM.js";import"./LinearProgress-D3l5RXyf.js";import"./Box-kIVDYx5b.js";import"./styled-Nawc0AZJ.js";import"./ResponseErrorPanel-COgl9D2O.js";import"./ErrorPanel-PVGJm0HF.js";import"./WarningPanel-Crn-oZQS.js";import"./ExpandMore-BAIt1MQc.js";import"./AccordionDetails-DYF6Eh22.js";import"./index-B9sM2jn7.js";import"./Collapse-CaN6QUlP.js";import"./MarkdownContent-yQFpwiWM.js";import"./CopyTextButton-C_VqlCth.js";import"./useCopyToClipboard-EXD7dSQo.js";import"./Tooltip-CISMnK3w.js";import"./useObjectRef-CVQgzBmI.js";import"./useOverlayTriggerState-BUhnrOWO.js";import"./utils-CFEXL_oF.js";import"./filterDOMProps-D3ytXdYl.js";import"./openLink-BHuhiuNo.js";import"./number-Dz5LQf61.js";import"./I18nProvider-2GEg0x1u.js";import"./useFocusRing-DwEcJWft.js";import"./useControlledState-Cl2jDhHE.js";import"./useTooltipTriggerState-1dqeMHJy.js";import"./animation-C1xTAfzJ.js";import"./useHover-Yg3evMYN.js";import"./ButtonIcon-BtuvVURU.js";import"./Button-C_eHCUOn.js";import"./Label-CLLdin76.js";import"./Hidden-hZYiuswn.js";import"./useLabel-BseNi7VN.js";import"./useLabels-ATCUyhQ7.js";import"./useButton-cYd91GN7.js";import"./usePress-BkXN7C2q.js";import"./textSelection-o5a6Uuyp.js";import"./getMetaValue-CCmEcMF9.js";import"./index-CW48VUp-.js";import"./Divider-CbfIfEcU.js";import"./CodeSnippet-AQ4tJOVN.js";import"./useApp-DaM75zxO.js";import"./index-H8_hJWT6.js";import"./WebStorage-CVvqIEkK.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-Dba6hIat.js";import"./useIsomorphicLayoutEffect-DhPEKLrk.js";import"./BUIProvider-Bx2LSctB.js";import"./useRouteRef-BMkGGupM.js";import"./index-BSks-Xvp.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
