import{j as e,r as o,Y as h}from"./iframe-qNBXTBGT.js";import{s as y,M as S}from"./api-DUltgWqP.js";import{c as L}from"./SearchResult-C216Fvto.js";import{S as s}from"./SearchResultList-D01405aX.js";import{S as q}from"./SearchContext-C-1KfXbm.js";import{L as f}from"./ListItemText-x9Wyb3TU.js";import{H as x}from"./DefaultResultListItem-DoxhAJnd.js";import{C as j}from"./icons-0G1bw1aS.js";import{w as P,c as C}from"./appWrappers-fY49r1ys.js";import{L as w}from"./ListItem-DTw9nVOc.js";import{L as A}from"./ListItemIcon-CvO1--8_.js";import{c as _}from"./Plugin-8DPoh8jM.js";import{S as R}from"./Grid-DHMpcnI4.js";import{L as W}from"./Link-BoSrEe9u.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-CxdnFujr.js";import"./useAsync-Cldem7ib.js";import"./useMountedState-DMuEexzy.js";import"./lodash-DzIz3-I-.js";import"./useElementFilter-DX560TuL.js";import"./componentData-DCNqOe_n.js";import"./List-Bw4DSo0K.js";import"./ListContext-Dhvog3c0.js";import"./translation-DDMfbzbm.js";import"./EmptyState-BqyaidL8.js";import"./makeStyles-NDekU5L0.js";import"./Progress-BlJXKK8P.js";import"./LinearProgress-DaMVrQsm.js";import"./Box-e0KGXT90.js";import"./styled-DmSSXiWO.js";import"./ResponseErrorPanel-ByuqN6NB.js";import"./ErrorPanel-xngH-G0m.js";import"./WarningPanel-zeQTHKUS.js";import"./ExpandMore-BK8wLetm.js";import"./AccordionDetails-B_PeDy0A.js";import"./index-B9sM2jn7.js";import"./Collapse-E5DAkC4Q.js";import"./MarkdownContent-BzaOZtW3.js";import"./CopyTextButton-Bi38PKvs.js";import"./useCopyToClipboard-h9NXz_jE.js";import"./Tooltip-DHeHmIDx.js";import"./useObjectRef-BNmeZnT9.js";import"./useOverlayTriggerState-DqmLOslw.js";import"./utils-AVybiMw9.js";import"./filterDOMProps-BShFhimH.js";import"./openLink-BtHwOCBM.js";import"./number-BFMhNfIB.js";import"./I18nProvider-dL-lQI6s.js";import"./useFocusRing-ltuK6PlH.js";import"./useControlledState-BQBnTp-X.js";import"./useTooltipTriggerState-CZTGA4uE.js";import"./animation-CJRsKKl0.js";import"./useHover-BBsnYm7C.js";import"./ButtonIcon-Bq3TnGYI.js";import"./Button-Dn-W9036.js";import"./Label-hx9_i2tY.js";import"./Hidden-BKAu-Ii0.js";import"./useLabel-DOqNDUlS.js";import"./useLabels-BcSFV1vO.js";import"./useButton-CErPt5ME.js";import"./usePress-CyxBreKO.js";import"./textSelection-B_K-A-YS.js";import"./getMetaValue-B-KgIa3m.js";import"./index-DE4PBhqx.js";import"./Divider-B4YtfEcG.js";import"./CodeSnippet-CM9IcZcX.js";import"./useApp-D6u3vTj7.js";import"./index-C7xKpQf5.js";import"./WebStorage-kBiMJcHK.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-sPvr4qYB.js";import"./useIsomorphicLayoutEffect-DO3KqPK7.js";import"./BUIProvider-B5eYhaW5.js";import"./useRouteRef-BumZZV-l.js";import"./index-BONsOiSi.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
