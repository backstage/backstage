import{j as e,r as o,Y as h}from"./iframe-XwtndbO8.js";import{s as y,M as S}from"./api-Dl3gl4z7.js";import{c as L}from"./SearchResult-BvH0k-PZ.js";import{S as s}from"./SearchResultList-BE82pyHM.js";import{S as q}from"./SearchContext-CiBgR1Mx.js";import{L as f}from"./ListItemText-CS3wwM6B.js";import{H as x}from"./DefaultResultListItem-dskir0Wo.js";import{C as j}from"./icons-DbDi6P33.js";import{w as P,c as C}from"./appWrappers-dJQoAUi8.js";import{L as w}from"./ListItem-j4hLsm1-.js";import{L as A}from"./ListItemIcon-BB80QMjV.js";import{c as _}from"./Plugin-CpBsMw9n.js";import{S as R}from"./Grid-D513z6rC.js";import{L as W}from"./Link-CEuQ2dCm.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-erY998KG.js";import"./useAsync-Gs0ZMIXc.js";import"./useMountedState-DHQuN0u5.js";import"./lodash-DuAVa9O4.js";import"./useElementFilter-DFR4HRam.js";import"./componentData-D8evI0gm.js";import"./List-DAY2n_AX.js";import"./ListContext-BWQv0Cvv.js";import"./translation-ChSMwI9e.js";import"./EmptyState-DazWFftA.js";import"./makeStyles-DqfOfnte.js";import"./Progress-CKiBkAEc.js";import"./LinearProgress-LmvS7MoP.js";import"./Box-CDAQb1Ir.js";import"./styled-Dv3qYaTm.js";import"./ResponseErrorPanel-Cq5-PdQq.js";import"./ErrorPanel-u2I5P5J8.js";import"./WarningPanel-BGOYGosj.js";import"./ExpandMore-SHOKWKio.js";import"./AccordionDetails-CUK791uC.js";import"./index-B9sM2jn7.js";import"./Collapse-CwVePwAT.js";import"./MarkdownContent-TIVx93Z4.js";import"./CopyTextButton-M-yz7RjK.js";import"./useCopyToClipboard-CGJbkDob.js";import"./Tooltip-z8yszrEW.js";import"./useObjectRef-BEP1v8vl.js";import"./useOverlayTriggerState-DWa3m2IM.js";import"./utils-BhIf5lxl.js";import"./filterDOMProps-CpuExmp7.js";import"./openLink-BRPB1VdZ.js";import"./number-CChR3gIQ.js";import"./I18nProvider-DJq88i7z.js";import"./useFocusRing-CraH8IUt.js";import"./useControlledState-1v6WQkue.js";import"./useTooltipTriggerState-DKTem69w.js";import"./animation-vgNRjuAj.js";import"./useHover-DIsnItk4.js";import"./ButtonIcon-i0jClRKA.js";import"./Button-DaLl8OOj.js";import"./Label-B9lWQlbY.js";import"./Hidden-Bc8osCFO.js";import"./useLabel-rfs9Oqx0.js";import"./useLabels-B9dVp-_0.js";import"./useButton-Cxkueug1.js";import"./usePress-DQK1N1pn.js";import"./textSelection-DTK5H4H6.js";import"./getMetaValue-BnQKwjI_.js";import"./index-DU8jizSs.js";import"./Divider-IepO5zPt.js";import"./CodeSnippet-C-6DDRXM.js";import"./useApp-DkVrTKBL.js";import"./index-CVZ5iPEd.js";import"./WebStorage-CLqely7b.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-Bff68fIG.js";import"./useIsomorphicLayoutEffect-Eb2WywiM.js";import"./BUIProvider-Dw3nvmIw.js";import"./useRouteRef-CfqC_d5_.js";import"./index-cX39nONS.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
