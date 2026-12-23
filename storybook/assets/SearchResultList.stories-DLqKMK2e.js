import{j as e,r as o,Y as h}from"./iframe-Czp0IO4u.js";import{s as y,M as S}from"./api-Bye6opKN.js";import{c as L}from"./SearchResult-Gz9htPgg.js";import{S as s}from"./SearchResultList-C6MNww7Q.js";import{S as q}from"./SearchContext-CWcX3cJK.js";import{L as f}from"./ListItemText-BOkzHZQJ.js";import{H as x}from"./DefaultResultListItem-DhyHo-R9.js";import{C as j}from"./icons-B8STL-Ex.js";import{w as P,c as C}from"./appWrappers-BNTOcZOS.js";import{L as w}from"./ListItem-CnJplLoU.js";import{L as A}from"./ListItemIcon-9XyEJZWh.js";import{c as _}from"./Plugin-DktnBul5.js";import{S as R}from"./Grid-Bnrb_rn-.js";import{L as W}from"./Link-C6jV1BTy.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-DCH-TnqQ.js";import"./useAsync-z29NGeHy.js";import"./useMountedState-DBPI4aRi.js";import"./lodash-BIiJb8PW.js";import"./useElementFilter-6YnN-Hbc.js";import"./componentData-CYncwuPR.js";import"./List-CfYa4neU.js";import"./ListContext-BDGk_PGl.js";import"./translation-PmzTWOQF.js";import"./EmptyState-BBI6htRb.js";import"./makeStyles-j7OK5hhA.js";import"./Progress-B0HFE2kJ.js";import"./LinearProgress-BL1B3zNH.js";import"./Box-CNFftkIK.js";import"./styled-DvpQmEJf.js";import"./ResponseErrorPanel-DV6-jpal.js";import"./ErrorPanel-Dg1UlE8w.js";import"./WarningPanel-BBPgQyht.js";import"./ExpandMore-Cdszgsh2.js";import"./AccordionDetails-Brwq1j6L.js";import"./index-B9sM2jn7.js";import"./Collapse-gzjpQvKU.js";import"./MarkdownContent-Dtw2hQiW.js";import"./CopyTextButton-BfOrBt5h.js";import"./useCopyToClipboard-CxNhM-R7.js";import"./Tooltip-DT2e4Ir8.js";import"./useObjectRef-DXxi5bBR.js";import"./useOverlayTriggerState-BYuA4xMY.js";import"./utils-CbZ_h1rv.js";import"./filterDOMProps-ZnuvTNwl.js";import"./openLink-Tes_WLqJ.js";import"./number-BGtq3P2n.js";import"./I18nProvider-BRg3Om4T.js";import"./useFocusRing-DA2zG5Jq.js";import"./useControlledState-BSU4l54r.js";import"./useTooltipTriggerState-CkXnyrbY.js";import"./animation-B6ssBlDN.js";import"./useHover-C_LVEcsq.js";import"./ButtonIcon-DWGPJOuL.js";import"./Button-De9ZQQ7g.js";import"./Label-DLAdbHi7.js";import"./Hidden-CnT28KOj.js";import"./useLabel-DWgpaGaQ.js";import"./useLabels-CpRbVLON.js";import"./useButton-BeGr9lto.js";import"./usePress-5VLyKv4W.js";import"./textSelection-R1gNQ9Xd.js";import"./getMetaValue-Dt6yCD7g.js";import"./index-B4ewpTJW.js";import"./Divider-B0HmHkD4.js";import"./CodeSnippet-DYGI3zxT.js";import"./useApp-CADgf7Cd.js";import"./index-7g8LZ60G.js";import"./WebStorage-DXaxnyh-.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-Dm32LfCN.js";import"./useIsomorphicLayoutEffect-CT61sATQ.js";import"./BUIProvider-CdJWhd0s.js";import"./useRouteRef-D3KOtoS1.js";import"./index-D7odr354.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
