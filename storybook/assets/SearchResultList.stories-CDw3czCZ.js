import{j as e,r as o,Z as h}from"./iframe-CCmbtHkd.js";import{s as y,M as S}from"./api-BAzGBvmF.js";import{c as L}from"./SearchResult-C0DwL0gW.js";import{S as s}from"./SearchResultList-BHvC-rrT.js";import{S as q}from"./SearchContext-DvGF-TYD.js";import{L as f}from"./ListItemText-DAkGxyEP.js";import{H as x}from"./DefaultResultListItem-C9IuVCrf.js";import{C as j}from"./icons-ED_XooWL.js";import{w as P,c as C}from"./appWrappers-B9SGTenw.js";import{L as w}from"./ListItem-Be38Fh1G.js";import{L as A}from"./ListItemIcon-BcajvPCH.js";import{c as _}from"./Plugin-DWL1m9TR.js";import{S as R}from"./Grid-50IFksx-.js";import{L as W}from"./Link-nyPAt9r0.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics--U83tD0T.js";import"./useAsync-BJ8dVjxO.js";import"./useMountedState-DJBMfL0X.js";import"./lodash-BbT_vlFs.js";import"./useElementFilter-DYKwixM6.js";import"./componentData-5BMijLty.js";import"./List-C1H_sfXE.js";import"./ListContext-CHp8u9A9.js";import"./translation-B8GjEhjE.js";import"./EmptyState-CksoHctw.js";import"./makeStyles-js4Y9p03.js";import"./Progress-BCyGCO2c.js";import"./LinearProgress-Dl0pvpHL.js";import"./Box-8pIwo5zj.js";import"./styled-B-PzB-WI.js";import"./ResponseErrorPanel-5EU_FtuB.js";import"./ErrorPanel-DZBQ5PbX.js";import"./WarningPanel-DZZ4rPly.js";import"./ExpandMore-DBnSHa5g.js";import"./AccordionDetails-wMifOWf0.js";import"./index-B9sM2jn7.js";import"./Collapse-NZIb_-HC.js";import"./MarkdownContent--RR6CEsb.js";import"./CopyTextButton-CIQS5RnY.js";import"./useCopyToClipboard-DNZzOlBW.js";import"./Tooltip-3iHOxtRP.js";import"./useObjectRef-ChiROROT.js";import"./useOverlayTriggerState-CEuq1blY.js";import"./utils-DXiOxQAM.js";import"./filterDOMProps-Dtayo38N.js";import"./openLink-Df-HDoBh.js";import"./number-CZ-G-uzB.js";import"./I18nProvider-K3A6EqLd.js";import"./useFocusRing-DdQYL9Tw.js";import"./useControlledState-CZPpSca_.js";import"./useTooltipTriggerState-_56ewbUu.js";import"./animation-DxlfGNHF.js";import"./useHover-D9bATm2k.js";import"./ButtonIcon-C5G8DDDy.js";import"./Button-BwGp70jI.js";import"./Label-D4hQ9kpa.js";import"./Hidden-DkKRqrky.js";import"./useLabel-DfRnM2A-.js";import"./useLabels-BSVd0Nkd.js";import"./useButton-DS-hDHX_.js";import"./usePress-CsWhCoxf.js";import"./textSelection-Qgp-OgiZ.js";import"./getMetaValue-BEted3jP.js";import"./index-CK4p-q5h.js";import"./Divider-RjxynIxv.js";import"./CodeSnippet-BBswQ5Ei.js";import"./useApp-4YkUv3BD.js";import"./index-BcpZDzK2.js";import"./WebStorage-y_HvvysB.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-ws3oKAL4.js";import"./useIsomorphicLayoutEffect-D13AKCet.js";import"./BUIProvider-iLynH-if.js";import"./useRouteRef-D-p6f4Uf.js";import"./index-mE4K84wM.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
