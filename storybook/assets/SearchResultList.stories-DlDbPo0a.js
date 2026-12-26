import{j as e,r as o,Y as h}from"./iframe-CD2zXzcs.js";import{s as y,M as S}from"./api-CLL5RClT.js";import{c as L}from"./SearchResult-D81SxQ8P.js";import{S as s}from"./SearchResultList-BsrLXvuV.js";import{S as q}from"./SearchContext-By4I39yS.js";import{L as f}from"./ListItemText-C5pU5F9z.js";import{H as x}from"./DefaultResultListItem-dc143Opg.js";import{C as j}from"./icons-B7i5sHGM.js";import{w as P,c as C}from"./appWrappers-DfBhGmXL.js";import{L as w}from"./ListItem-BihC3at1.js";import{L as A}from"./ListItemIcon-BnVSoZVp.js";import{c as _}from"./Plugin-EndzyHmu.js";import{S as R}from"./Grid-CZwobmWM.js";import{L as W}from"./Link-B4oycd41.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-C4W8stco.js";import"./useAsync-CoflnOJI.js";import"./useMountedState-D9BIT7C_.js";import"./lodash-B4l-vJgg.js";import"./useElementFilter-CmVCc6G0.js";import"./componentData-DkgCQWH1.js";import"./List-yPf__Dqy.js";import"./ListContext-Iz-zyCow.js";import"./translation-DxuOyUU5.js";import"./EmptyState-IP-2GoW5.js";import"./makeStyles-CT29PzW4.js";import"./Progress-BTJvxhyI.js";import"./LinearProgress-Bkv32Nqd.js";import"./Box-DzCkmBZm.js";import"./styled-B9gxmXwu.js";import"./ResponseErrorPanel-CeAcBYfk.js";import"./ErrorPanel-DojAdK_1.js";import"./WarningPanel-Or6BtJ3B.js";import"./ExpandMore-CWfnKJsy.js";import"./AccordionDetails-Dxf6O6Mk.js";import"./index-B9sM2jn7.js";import"./Collapse-Ck2TRCsE.js";import"./MarkdownContent-CgAIAM3b.js";import"./CopyTextButton-DcDyfMyY.js";import"./useCopyToClipboard-C-m6LzF_.js";import"./Tooltip-D2LorJG_.js";import"./useObjectRef-DJRh9JGT.js";import"./useOverlayTriggerState-2Em1B9I2.js";import"./utils-Cj-oO68f.js";import"./filterDOMProps-Umtix6XL.js";import"./openLink-BXXgcBlN.js";import"./number-D1CSN5V1.js";import"./I18nProvider-C7ftY33w.js";import"./useFocusRing-W3-tBIz4.js";import"./useControlledState-CRXFSynv.js";import"./useTooltipTriggerState-CaheGJEl.js";import"./animation-BsP_TlyG.js";import"./useHover-B3zKue9k.js";import"./ButtonIcon-CJivZjOU.js";import"./Button-BB9k1ggQ.js";import"./Label-ChYh3kUK.js";import"./Hidden-CrgFtWjX.js";import"./useLabel-WQDOiWnm.js";import"./useLabels-BNWSunDM.js";import"./useButton-DKhLijhh.js";import"./usePress-DaROBpOK.js";import"./textSelection-DYEgcXW1.js";import"./getMetaValue-mx_gdn-H.js";import"./index-BspdXi3g.js";import"./Divider-BpYP0PtE.js";import"./CodeSnippet-BQbC8eso.js";import"./useApp-BMLpxTTn.js";import"./index-Beao2-J4.js";import"./WebStorage-TQuWK4fb.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-BekcnNJZ.js";import"./useIsomorphicLayoutEffect-D9kiV03B.js";import"./BUIProvider-BNGSG2qf.js";import"./useRouteRef-BoGLwm9B.js";import"./index-Dl8vGag4.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
